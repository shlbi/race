/* Normalize and format race facts, derive quality scores and rank matches. */
import exchange from "./fx.json";
export const currencies = Object.keys(exchange.rates);
export const rateDate = exchange.asOf;
export const sports = [
  "Road",
  "Trail",
  "Ultra",
  "Triathlon",
  "Cycling",
  "Other",
];
export const statuses = ["unknown", "open", "closed", "waitlist", "upcoming"];
/** Return the current UTC calendar day for comparisons. */
export const today = () => new Date().toISOString().slice(0, 10);
/** Localize a region code and fall back to the original code when needed. */
export function countryName(code, lang = "en") {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code;
  } catch {
    return code || "";
  }
}
/** Convert a reported entry fee using the stored exchange-rate snapshot. */
export function amount(r, currency) {
  if (
    r.price == null ||
    r.price === "" ||
    !exchange.rates[r.currency || "USD"] ||
    !exchange.rates[currency]
  )
    return null;
  return (
    (Number(r.price) * exchange.rates[currency]) /
    exchange.rates[r.currency || "USD"]
  );
}
/** Format the fee in the requested currency and mark conversions as estimates. */
export function money(r, currency) {
  const v = amount(r, currency);
  return v == null
    ? "—"
    : (currency !== r.currency && r.currency ? "≈ " : "") +
        new Intl.NumberFormat("en", {
          style: "currency",
          currency,
          maximumFractionDigits: 0,
        }).format(v);
}
/** Calculate individual quality factors from the evidence present in a race record. */
export function trust(r) {
  const age = r.checkedAt
    ? (Date.now() - Date.parse(r.checkedAt)) / 86400000
    : Infinity;
  return [
    [
      "Core details",
      [r.title, r.date, r.city, r.country, r.sport].filter(Boolean).length * 5,
      25,
    ],
    [
      "Bilingual details",
      r.titleZh && r.descriptionZh ? 18 : r.titleZh ? 9 : 0,
      18,
    ],
    [
      "Location",
      Number.isFinite(r.lat) && Number.isFinite(r.lon)
        ? r.coordinateType === "venue"
          ? 15
          : 9
        : r.city
          ? 4
          : 0,
      15,
    ],
    [
      "Registration",
      r.url ? (r.status && r.status !== "unknown" ? 14 : 6) : 0,
      14,
    ],
    ["Event media", r.imageUrl ? 10 : 0, 10],
    ["Source freshness", age <= 7 ? 8 : age <= 30 ? 6 : age <= 90 ? 3 : 0, 8],
    [
      "Course details",
      [
        r.distances,
        r.course,
        r.difficulty,
        r.certification,
        r.altitude != null,
      ].filter(Boolean).length * 2,
      10,
    ],
    ["Verified organizer", r.verified && r.claimed ? 8 : 0, 8],
  ];
}
/** Combine the available quality points into a score capped at 100. */
export const quality = (r) =>
  Math.min(
    100,
    trust(r).reduce(/* Add the earned points for this quality factor. */ (sum, x) => sum + x[1], 0),
  );
/** Match discipline names and distinguish half and full marathon listings. */
export function matchesSport(r, s) {
  if (!s) return true;
  const d = (r.distances || "") + " " + r.title;
  if (s === "Marathon")
    return (
      /42[.,]?2|\bfull marathon\b|\bmarathon\b/i.test(d) &&
      (!/half marathon/i.test(d) || /42[.,]?2|full marathon/i.test(d))
    );
  if (s === "Half marathon") return /half|21[.,]?1|13[.,]1/i.test(d);
  return s.toLowerCase() === String(r.sport).toLowerCase();
}
/** Apply the shared catalog filters and requested ordering. */
export function filtered(rows, f = {}) {
  let from = f.from,
    to = f.to;
  if (from && to && from > to) [from, to] = [to, from];
  const now = today();
  const q = (f.q || "").trim().toLowerCase();
  return rows
    .filter(/* Evaluate the complete set of filters against one race edition. */ (r) => {
      const last = r.endDate || r.date;
      const search = [
        r.id,
        r.title,
        r.titleZh,
        r.city,
        r.region,
        r.country,
        countryName(r.country),
        r.host,
        r.distances,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const v = amount(r, f.currency || "USD");
      return (
        (!q || search.includes(q)) &&
        (!f.place ||
          r.city === f.place ||
          r.region === f.place ||
          r.country === f.place) &&
        (!f.country || r.country === f.country) &&
        matchesSport(r, f.sport) &&
        (!f.distance ||
          String(r.distances || "")
            .toLowerCase()
            .includes(f.distance.toLowerCase())) &&
        (!f.status || r.status === f.status) &&
        (!f.period ||
          f.period === "all" ||
          (f.period === "past" ? last < now : last >= now)) &&
        (!from || last >= from) &&
        (!to || r.date <= to) &&
        (!f.format || r.format === f.format) &&
        (!f.course ||
          (r.course || (["Road", "Trail"].includes(r.sport) ? r.sport : "")) ===
            f.course) &&
        (!f.difficulty || r.difficulty === f.difficulty) &&
        (!f.cert ||
          String(r.certification || "")
            .toLowerCase()
            .includes(f.cert.toLowerCase())) &&
        (!f.altitude ||
          (r.altitude != null && Number(r.altitude) <= +f.altitude)) &&
        (!f.min || (v != null && v >= +f.min)) &&
        (!f.max || (v != null && v <= +f.max)) &&
        (!f.month || r.date.startsWith(f.month))
      );
    })
    .sort(/* Order editions by the chosen criterion and break ties consistently. */ (a, b) =>
      f.sort === "rated"
        ? (b.rating || 0) - (a.rating || 0) || b.date.localeCompare(a.date)
        : f.sort === "name"
          ? a.title.localeCompare(b.title)
          : f.period === "past" || f.sort === "latest"
            ? b.date.localeCompare(a.date)
            : a.date.localeCompare(b.date) || a.title.localeCompare(b.title),
    );
}
/** Rank upcoming editions against a runner’s stated constraints. */
export function ranked(rows, p) {
  return rows
    .filter(/* Exclude editions that have already ended. */ (r) => (r.endDate || r.date) >= today())
    .map(/* Score a race and retain the reasons for its ranking. */ (r) => {
      let score = 0,
        total = 0;
      const reasons = [];
      /** Add a criterion’s weight and record a reason only when it matches. */
      function factor(label, w, valid) {
        total += w;
        if (valid) {
          score += w;
          reasons.push(label);
        }
      }
      if (p.sport) factor("Discipline", 24, matchesSport(r, p.sport));
      if (p.country) factor("Country", 19, r.country === p.country);
      if (p.month) factor("Month", 16, r.date.startsWith(p.month));
      if (p.difficulty) factor("Difficulty", 12, r.difficulty === p.difficulty);
      if (p.format) factor("Format", 10, r.format === p.format);
      if (p.max) {
        const v = amount(r, p.currency || "USD");
        factor("Budget", 15, v != null && v <= +p.max);
      }
      factor("Registration open", 10, r.status === "open");
      factor("Official link", 7, !!r.url);
      total += 15;
      score += quality(r) * 0.15;
      return { r, score: Math.round((score * 100) / total), reasons };
    })
    .sort(/* Sort by descending fit score, then by race date. */ (a, b) => b.score - a.score || a.r.date.localeCompare(b.r.date));
}
/** Accept an absolute HTTP or HTTPS destination for outbound links. */
export function safeLink(value) {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}
/** Format an ISO event date without shifting its calendar day across time zones. */
export function prettyDate(
  date,
  lang = "en",
  opts = { month: "short", day: "numeric", year: "numeric" },
) {
  if (!date) return "—";
  return new Date(date.slice(0, 10) + "T12:00:00Z").toLocaleDateString(lang, {
    ...opts,
    timeZone: "UTC",
  });
}
/** Choose a discipline-specific illustration or deterministic road-race variant. */
export function poster(r, index = 0) {
  if (r.sport === "Trail" || r.sport === "Ultra") return "trail";
  if (r.sport === "Triathlon") return "tri";
  if (r.sport === "Cycling") return "bike";
  return ["sunrise", "blue", "pink"][
    (Math.abs(
      [...String(r.id)].reduce(/* Fold each ID character into the poster-variant hash. */ (a, c) => (a * 31 + c.charCodeAt(0)) | 0, 0),
    ) +
      index) %
      3
  ];
}
