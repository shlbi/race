/* Deliver opted-in athlete change digests and race reminders. */
import { all, now, races } from "./db";
import { today } from "./model";
/** Send opt-in daily digests for race changes and reminders and record delivery per user and day. */
export async function deliverDigests(db, env, origin) {
  if (!env.RESEND_API_KEY || !env.ALERT_FROM)
    return { configured: false, sent: 0 };
  const day = today();
  const people = await all(
    db
      .prepare(
        "SELECT p.uid,p.payload FROM passport p WHERE CAST(p.payload ->> 'emailAlerts' AS TEXT) IN ('true','1') AND NOT EXISTS(SELECT 1 FROM mailed m WHERE m.uid=p.uid AND m.day=?) LIMIT 40",
      )
      .bind(day),
  );
  if (!people.length) return { configured: true, sent: 0 };
  const events = new Map((await races(db)).map(/* Index event details for the saved-race lookups. */ (r) => [r.id, r]));
  let sent = 0;
  for (const person of people) {
    const p = JSON.parse(person.payload);
    if (!p.email) continue;
    const fav = await all(
      db
        .prepare("SELECT race,alerts FROM favorite WHERE uid=?")
        .bind(person.uid),
    );
    const since = new Date(Date.now() - 86400000).toISOString();
    const lines = [];
    for (const f of fav) {
      const r = events.get(f.race);
      if (!r) continue;
      const text = [];
      if (f.alerts) {
        const rows = await all(
          db
            .prepare(
              "SELECT fields FROM race_change WHERE race=? AND created>=?",
            )
            .bind(r.id, since),
        );
        const changed = [
          ...new Set(rows.flatMap(/* Decode changed fields recorded since the previous day. */ (x) => JSON.parse(x.fields))),
        ].filter(/* Retain changes the runner subscribed to receive. */ (k) => !p.alertFields || p.alertFields.includes(k));
        if (changed.length) text.push("Updated: " + changed.join(", "));
      }
      if (
        p.reminders &&
        [1, 7].includes(
          Math.round((Date.parse(r.date) - Date.parse(day)) / 86400000),
        )
      )
        text.push("Race day " + r.date);
      if (text.length)
        lines.push(
          r.title +
            " — " +
            text.join(". ") +
            "\n" +
            origin +
            "/en/events/" +
            encodeURIComponent(r.id),
        );
    }
    if (lines.length) {
      const key = "race-digest-" + day + "-" + person.uid;
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify({
          from: env.ALERT_FROM,
          to: [p.email],
          subject: "Your WorldEndurance race updates",
          text:
            lines.join("\n\n") +
            "\n\nManage alerts: " +
            origin +
            "/en/passport",
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;
      sent++;
    }
    await db
      .prepare("INSERT INTO mailed(uid,day) VALUES(?,?) ON CONFLICT DO NOTHING")
      .bind(person.uid, day)
      .run();
  }
  return { configured: true, sent };
}
