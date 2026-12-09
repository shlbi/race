# Check allowlisted official race pages and submit signed observations.
"""Refresh allowlisted public event pages and deliver signed observations to the private Site.
Run with python3 official-source-check.py https://<your-site>.chatgpt.site
Read the Site service token through a hidden prompt. Do not put it in shell arguments.
"""
import concurrent.futures
import datetime
import getpass
import hashlib
import hmac
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from html import unescape

SOURCES = {
    "run-run-rudolph-2026-12-19": "https://www.s2fevents.com/charlotteevents/run-run-rudolph-5k-10k-2",
    "charlotte-10-miler-4-mile-run-2027-02-20": "https://www.s2fevents.com/charlotteevents/charlotte-10-miler-4-mile-run-3",
    "ccc-2027-08-25": "https://montblanc.utmb.world/en/races/ccc",
    "chianti-ultra-trail-2027-03-20": "https://chianti.utmb.world/races/CUT",
    "mut-100-2027-05-29": "https://mut.utmb.world/en/races/mut100",
    "elizabeth-8k-2027-04-24": "https://raceroster.com/events/2027/140366/2027-elizabeth-8k",
    "umstead-100-2027-04-03": "https://umstead100.org/",
}

# Return the first dated event in a nested JSON-LD document.
def event_data(obj):
    if isinstance(obj, list):
        for child in obj:
            hit = event_data(child)
            if hit:
                return hit
    if isinstance(obj, dict):
        kind = obj.get("@type", [])
        if isinstance(kind, str):
            kind = [kind]
        if any(k in ("Event", "SportsEvent") for k in kind) and obj.get("startDate"):
            return {k: obj[k] for k in ("@type", "name", "startDate", "endDate", "offers") if k in obj}
        for child in obj.values():
            if isinstance(child, (dict, list)):
                hit = event_data(child)
                if hit:
                    return hit
    return None

# Fetch one allowlisted page and collect its supported fields.
def collect(pair):
    key, url = pair
    req = urllib.request.Request(url, headers={"Accept":"text/html","User-Agent":"WorldEndurance-Calendar/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=15) as res:
            data = res.read(3300000).decode("utf-8", "replace")
        snippet = ""
        for script in re.findall(r'<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script\s*>', data, re.I):
            try:
                event = event_data(json.loads(script))
            except ValueError:
                continue
            if event:
                snippet = '<script type="application/ld+json">' + json.dumps(event,ensure_ascii=False).replace("</","<\\/") + "</script>"
                break
        if key.startswith("umstead-") and re.search(r"for 2027 are over\. The race is full\.", unescape(re.sub("<[^>]*>"," ",data)), re.I):
            snippet += " for 2027 are over. The race is full."
        if key.startswith("elizabeth-") and re.search(r"registration-fees__pricing-sub-event-block-conditions-text[^>]*>\s*Now registering", data, re.I):
            snippet += '<span class="registration-fees__pricing-sub-event-block-conditions-text">Now registering</span>'
        if not snippet:
            raise ValueError("No edition-specific source evidence")
        return {"id":key,"url":url,"html":snippet}
    except (OSError,ValueError) as error:
        print(json.dumps({"id":key,"sourceError":str(error)[:120]}),flush=True)
        return None

class PrivateHostOnly(urllib.request.HTTPRedirectHandler):
    # Decline redirects so the signed request stays on the configured origin.
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

# Authenticate the checker, collect observations and submit the signed batch.
def main():
    origin = sys.argv[1].rstrip("/")
    parsed = urllib.parse.urlsplit(origin)
    if parsed.scheme!="https" or parsed.hostname!="worldendurance-race-calendar-saif.alshalabi-s384.chatgpt.site" or parsed.path or parsed.query or parsed.username:
        raise SystemExit("Use this installation's exact verified HTTPS origin.")
    token=getpass.getpass("Site service credential: ")
    key=hashlib.sha256(("worldendurance-source-v1:"+token).encode()).hexdigest().encode()
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:
        items=[r for r in executor.map(collect,SOURCES.items()) if r]
    if not items:
        raise SystemExit("No official pages could be checked.")
    envelope=json.dumps({"time":time.time(),"items":items},ensure_ascii=False,separators=(",",":"))
    headers={"Content-Type":"application/json","OAI-Sites-Authorization":"Bearer "+token,"X-Source-Signature":hmac.new(key,envelope.encode(),hashlib.sha256).hexdigest()}
    req=urllib.request.Request(origin+"/api/verified-source-checks",data=json.dumps({"envelope":envelope}).encode(),headers=headers)
    with urllib.request.build_opener(PrivateHostOnly()).open(req,timeout=45) as res:
        print(res.read().decode())

if __name__=="__main__":
    main()
