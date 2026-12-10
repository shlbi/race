/* Race details, comparisons, personalized matches and the athlete passport. */
"use client";
import { emailAuth, signInHref } from "../lib/auth-links";
import { UnavailablePage } from "./availability";
import React, { useState, useEffect } from "react";
import {
  A,
  Btn,
  Card,
  Cover,
  Empty,
  Field,
  Icon,
  PageHead,
  Select,
  Status,
  calendarFile,
  useApp,
} from "./ui";
import {
  countryName,
  quality,
  prettyDate,
  ranked,
  trust,
  today,
  money,
  safeLink,
} from "../lib/world/model";
import {
  countryOptions,
  sportOptions,
  formatOptions,
  difficultOptions,
} from "./discover";
/** Present one catalog edition with its entry link, provenance and moderated runner notes. */
export function Detail({ id }) {
  const a = useApp();
  const { all, t, lang, currency, me, saved, toggle, go, api, notify, share } =
    a;
  const r = all.find(/* Accept the edition's canonical or imported ID. */ (x) => x.id === id || x.id === "we-" + id);
  id = r?.id || id;
  const [posts, P] = useState([]),
    [refresh, R] = useState(null),
    [work, W] = useState(false),
    [note, N] = useState(""),
    [rating, S] = useState(""),
    [err, E] = useState("");
  useEffect(/* Record a view and load approved community notes when the edition changes. */ () => {
    if (!r) return;
    if (me.signedIn) api("engagement", { id, kind: "view" }).catch(/* Keep view tracking failures from interrupting the race page. */ () => {});
    api("community?id=" + encodeURIComponent(id))
      .then(P)
      .catch(/* Show the community-loading error beside the reviews. */ (e) => E(e.message));
  }, [id, !!r, me.signedIn]);
  if (!r && a.catalogMode === "loading") {
    return <p className="availability-page" role="status">{t("Looking up this race…", "正在查找赛事…")}</p>;
  }
  if (!r) return <UnavailablePage kind={a.catalogMode === "error" ? "offline" : "race"} />;
  const finished = (r.endDate || r.date) < today(),
    known = refresh || r;
  const time =
    r.time || t("See organizer for start time", "开始时间请查看主办方信息");
  const official = safeLink(r.url);
  const sourceLink = safeLink(r.sourceUrl) || official;
  const entry = !finished && ["open", "waitlist"].includes(known.status)
    ? safeLink(r.registerUrl) || official
    : official;
  const checkable =
    [
      "run-run-rudolph-2026-12-19",
      "charlotte-10-miler-4-mile-run-2027-02-20",
      "ccc-2027-08-25",
      "chianti-ultra-trail-2027-03-20",
      "mut-100-2027-05-29",
      "umstead-100-2027-04-03",
      "elizabeth-8k-2027-04-24",
    ].includes(id) || /^rsu-/.test(id);
  const fav = me.favorites?.find(/* Find this runner’s alert preference for the current edition. */ (f) => f.race === id);
  const registrationStamp = known.registrationCheckedAt || known.checkedAt;
  const stamp = known.checkedAt
    ? new Date(known.checkedAt).toLocaleString(lang, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
  /** Send a comment or a completed-race rating to moderation. */
  async function submit(e) {
    e.preventDefault();
    W(true);
    E("");
    try {
      await api("request", {
        kind: "review",
        race: id,
        message: note,
        rating: Number(rating),
        name: me.profile?.name,
      });
      N("");
      S("");
      notify(t("Submitted for moderation", "已提交审核"));
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  /** Render one labeled race fact with its icon. */
  const fact = (icon, label, data) => (
    <div className="fact">
      <span className="fact-icon">
        <Icon name={icon} />
      </span>
      <div>
        <small>{label}</small>
        <b>{data || t("Not provided", "未提供")}</b>
      </div>
    </div>
  );
  return (
    <>
      <div className="detail-nav">
        <A to={finished ? "/events/past" : "/"} className="back">
          <Icon name="left" />
          {t("Race calendar", "赛事日历")}
        </A>
        <div>
          <Btn icon="share" onClick={/* Share a link to this race edition. */ () => share(r.title)}>
            {t("Share", "分享")}
          </Btn>
          <Btn icon="save" onClick={/* Toggle this race in the runner’s saved list. */ () => toggle(r)}>
            {saved(id) ? t("Saved", "已收藏") : t("Save", "收藏")}
          </Btn>
        </div>
      </div>
      <div className="detail-layout">
        <main>
          <Cover r={r} hero />
          <div className="detail-heading">
            <div className="badges">
              <span className="tag">{r.sport}</span>
              <span className="tag">{r.format || t("In person", "线下")}</span>
            </div>
            <h1>{lang === "zh" ? r.titleZh || r.title : r.title}</h1>
            {r.host && (
              <p>
                {t("Hosted by", "主办方")} <b>{r.host}</b>
                {r.verified && <Icon name="trust" />}
              </p>
            )}
          </div>
          <section className="detail-section">
            <h2>{t("About this race", "赛事简介")}</h2>
            <p>
              {(lang === "zh" ? r.descriptionZh : "") ||
                r.description ||
                t(
                  "Full event instructions are available from the organizer.",
                  "详细赛事说明请参阅主办方网站。",
                )}
            </p>
            <div className="fact-grid">
              {fact("route", t("Distance", "距离"), r.distances)}
              {fact("mountain", t("Course", "赛道"), r.course || r.sport)}
              {r.difficulty &&
                fact("activity", t("Difficulty", "难度"), r.difficulty)}
              {r.altitude != null &&
                fact("mountain", t("Altitude", "海拔"), r.altitude + " m")}
              {r.certification &&
                fact("trust", t("Certification", "认证"), r.certification)}
              {r.price != null &&
                fact("flag", t("Entry from", "报名费用起"), money(r, currency))}
            </div>
          </section>
          <section className="detail-section">
            <h2>{t("Location", "地点")}</h2>
            {fact(
              "pin",
              r.venue || r.city,
              [r.city, r.region, countryName(r.country, lang)]
                .filter(Boolean)
                .join(", "),
            )}
            <a
              className="text-btn"
              href={
                "https://www.openstreetmap.org/search?query=" +
                encodeURIComponent(
                  [r.venue, r.city, r.region, r.country]
                    .filter(Boolean)
                    .join(", "),
                )
              }
              target="_blank"
              rel="noreferrer"
            >
              {t("Open location map", "打开地图")}{" "}
              <Icon name="external" size={15} />
            </a>
          </section>
          <details className="info-disclosure">
            <summary>
              {t("Source & verification", "来源与核验")}
              <span>{quality(r)}/100</span>
            </summary>
            <p>
              {t("Source", "来源")} ·{" "}
              {sourceLink ? (
                <a href={sourceLink} target="_blank" rel="noreferrer">{r.source}</a>
              ) : (
                r.source || t("Source link pending", "来源链接待补充")
              )}
              <br />
              {t("Checked", "核验时间")} · {stamp}
              <br />
              {t("Organizer ownership", "主办方认领")} ·{" "}
              {r.claimed ? t("Claimed", "已认领") : t("Unclaimed", "待认领")}
              {r.enriched && (
                <>
                  <br />
                  {t(
                    "AI translation reviewed by an editor",
                    "AI 翻译已经编辑审核",
                  )}
                </>
              )}
            </p>
            <div className="scores">
              {trust(r).map(/* Show earned points against the maximum for one quality factor. */ ([l, n, m]) => (
                <div key={l}>
                  <span>{l}</span>
                  <progress value={n} max={m} />
                  <b>
                    {n}/{m}
                  </b>
                </div>
              ))}
            </div>
            <A to={"/organizer?kind=claim&race=" + id}>
              {t("Claim this race", "认领赛事")}
            </A>
          </details>
          <section className="detail-section">
            <h2>{t("Runner reviews", "跑者评论")}</h2>
            {posts.length ? (
              posts.map(/* Render an approved review with its optional star rating. */ (p, i) => (
                <div className="review" key={i}>
                  <b>{p.name}</b>
                  {p.rating > 0 && <small>{"★".repeat(p.rating)}</small>}
                  <p>{p.message}</p>
                </div>
              ))
            ) : (
              <p>
                {t(
                  "Be the first to leave a race note.",
                  "成为第一位分享赛事笔记的跑者。",
                )}
              </p>
            )}
            <form className="form-stack" onSubmit={submit}>
              {finished && (
                <Field label={t("Race rating", "赛事评分")}>
                  <Select
                    value={rating}
                    onChange={S}
                    placeholder={t("Comment only", "仅评论")}
                    options={[1, 2, 3, 4, 5].map(/* Pair each rating value with its star label. */ (x) => [x, "★".repeat(x)])}
                  />
                </Field>
              )}
              <textarea
                aria-label="Race note"
                value={note}
                onChange={/* Keep the comment draft in sync with the textarea. */ (e) => N(e.target.value)}
                placeholder={t(
                  "Share a question or race note…",
                  "分享你的问题或赛事笔记…",
                )}
                maxLength={3000}
              />
              <button
                disabled={work || (!note.trim() && !rating)}
                className="btn dark"
              >
                {t("Submit for review", "提交审核")}
              </button>
            </form>
            {err && <p role="alert">{err}</p>}
          </section>
        </main>
        <aside className="detail-side">
          <div className="entry-card">
            <div className="fact big">
              <span className="date-tile">
                <small>{prettyDate(r.date, lang, { month: "short" })}</small>
                <b>{Number(r.date.slice(8, 10))}</b>
              </span>
              <div>
                <b>
                  {prettyDate(r.date, lang, {
                    weekday: "short",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </b>
                <small>
                  {time}
                  {r.endDate && r.endDate !== r.date
                    ? " – " + prettyDate(r.endDate, lang)
                    : ""}
                </small>
              </div>
            </div>
            {fact("pin", r.city, r.venue || countryName(r.country, lang))}
            <hr />
            <div className="entry-status">
              <Status value={known.status} />
              <small>
                {known.source} · {t("Entry checked", "报名核验")}{" "}
                {registrationStamp ? prettyDate(registrationStamp, lang) : "—"}
              </small>
            </div>
            {entry ? (
              <a
                className="btn primary wide"
                href={entry}
                onClick={/* Record an outbound registration click without delaying navigation. */ () =>
                  me.signedIn && api("engagement", { id, kind: "entry" }).catch(/* Allow the registration link to proceed if analytics fail. */ () => {})
                }
                target="_blank"
                rel="noreferrer"
              >
                {finished ||
                known.status === "closed" ||
                known.status === "unknown"
                  ? t("Visit official race page", "访问官方赛事页面")
                  : known.status === "waitlist"
                    ? t("View official waitlist", "查看官方候补")
                    : t("Official registration", "官方报名")}
                <Icon name="external" size={16} />
              </a>
            ) : (
              <Btn tone="wide subtle" icon="link" onClick={/* Explain how to proceed when the organizer supplied no URL. */ () => a.explainFeature("registration", r)}>
                {t("Registration information", "报名信息")}
              </Btn>
            )}
            {checkable && (
              <Btn
                icon="refresh"
                tone="wide subtle"
                disabled={work}
                onClick={/* Recheck the provider and reload the catalog after a successful update. */ async () => {
                  if (/^rsu-/.test(id) && me.features?.runsignup === false) {
                    a.explainFeature("runsignup", r);
                    return;
                  }
                  W(true);
                  try {
                    const info = await api("refresh", { id });
                    R(info);
                    await a.refreshCatalog();
                    notify(t("Source checked", "已核验来源"));
                  } catch (e) {
                    notify(e.message);
                  } finally {
                    W(false);
                  }
                }}
              >
                {t("Refresh from source", "刷新来源信息")}
              </Btn>
            )}
          </div>
          <div className="action-list">
            <button onClick={/* Download a calendar invitation for this edition. */ () => calendarFile(r)}>
              <Icon name="date" />
              {t("Add to calendar", "添加到日历")}
            </button>
            <button onClick={/* Toggle change notifications for this race. */ () => toggle(r, true)}>
              <Icon name="bell" />
              {fav?.alerts
                ? t("Turn off race alerts", "关闭赛事提醒")
                : t("Notify me of changes", "通知我赛事变更")}
            </button>
            <button onClick={/* Start a comparison with this race selected. */ () => go("/events/compare?ids=" + id)}>
              <Icon name="compare" />
              {t("Compare this race", "对比赛事")}
            </button>
            <A to={"/organizer?kind=report&race=" + id}>
              <Icon name="report" />
              {t("Report a listing or safety issue", "报告赛事或安全问题")}
            </A>
          </div>
        </aside>
      </div>
    </>
  );
}
/** Compare up to three distinct editions and preserve the selection in the URL. */
export function Compare() {
  const { all, t, lang, currency, go, params, share } = useApp();
  const [ids, I] = useState(
    (params.get("ids") || "").split(",").filter(Boolean).slice(0, 3),
  );
  const selected = ids
    .map(/* Resolve each selected ID to a catalog record. */ (id) => all.find(/* Match the current comparison ID. */ (r) => r.id === id))
    .filter(Boolean);
  /** Replace one comparison slot and remove duplicate selections. */
  function change(i, v) {
    const next = [...ids];
    next[i] = v;
    const filtered = [...new Set(next.filter(Boolean))];
    I(filtered);
    const u = new URL(location.href);
    u.searchParams.set("ids", filtered.join(","));
    history.replaceState({}, "", u);
  }
  const fields = [
    [t("Date", "日期"), /* Format the edition date in the reader’s language. */ (r) => prettyDate(r.date, lang)],
    [
      t("Location", "地点"),
      /** Display the city and localized country name. */
      (r) => r.city + ", " + countryName(r.country, lang),
    ],
    [t("Distance", "距离"), /* Show the reported distances. */ (r) => r.distances],
    [t("Discipline", "项目"), /* Show the event discipline. */ (r) => r.sport],
    [t("Course", "赛道"), /* Show the reported course surface. */ (r) => r.course],
    [t("Difficulty", "难度"), /* Show the organizer’s difficulty classification. */ (r) => r.difficulty],
    [t("Entry fee", "费用"), /* Format the entry fee in the chosen currency. */ (r) => money(r, currency)],
    [t("Registration", "报名"), /* Render the registration state with its text label. */ (r) => <Status value={r.status} />],
    [t("Organizer", "主办方"), /* Identify the organizer for this edition. */ (r) => r.host],
    [
      t("Runner rating", "跑者评分"),
      /** Format the community rating, leaving unrated races blank. */
      (r) => (r.rating ? r.rating.toFixed(1) + " ★" : "—"),
    ],
    [t("Information quality", "信息质量"), /* Show the record’s information quality score out of 100. */ (r) => quality(r) + "/100"],
    [t("Source", "来源"), /* Display the source recorded for this edition. */ (r) => r.source],
  ];
  return (
    <>
      <PageHead
        kicker={t("Race tools", "赛事工具")}
        title={t("Compare races", "赛事对比")}
      >
        {t(
          "Choose up to three races to compare their courses, entry fees and dates.",
          "最多选择三项赛事，比对赛道、费用及日期。",
        )}
      </PageHead>
      <div className="panel">
        <div className="compare-picks">
          {[0, 1, 2].map(/* Build a searchable picker for one comparison slot. */ (i) => (
            <Field key={i} label={t("Race", "赛事") + " " + (i + 1)}>
              <RacePicker
                rows={all.filter(/* Keep the current choice available and exclude races in other slots. */ (r) => !ids.includes(r.id) || r.id === ids[i])}
                value={ids[i] || ""}
                onChange={/* Replace the race in this slot. */ (v) => change(i, v)}
              />
            </Field>
          ))}
        </div>
        {selected.length >= 2 ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th></th>
                    {selected.map(/* Link a comparison column to its full race details. */ (r) => (
                      <th key={r.id}>
                        <Cover r={r} />
                        <A to={"/events/" + r.id}>{r.title}</A>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {fields.map(/* Build a row for one comparison criterion. */ ([label, fn]) => (
                    <tr key={label}>
                      <th>{label}</th>
                      {selected.map(/* Evaluate the current criterion for this race. */ (r) => (
                        <td key={r.id}>{fn(r) || "—"}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Btn
              icon="share"
              onClick={/* Share the current race comparison. */ () => share(t("Race comparison", "赛事对比"))}
            >
              {t("Share comparison", "分享对比")}
            </Btn>
          </>
        ) : (
          <Empty
            title={t("Choose two races to compare", "选择两项赛事开始对比")}
          />
        )}
      </div>
    </>
  );
}
/** Resolve typed names or IDs into unambiguous race selections. */
export function RacePicker({ rows, value, onChange, required = false }) {
  const { t } = useApp();
  const [q, Q] = useState("");
  const id = React.useId();
  return (
    <div className="picker">
      <input
        list={id}
        aria-label={t("Search race name or ID", "搜索赛事名称或编号")}
        value={q || rows.find(/* Find the selected race’s display name. */ (r) => r.id === value)?.title || ""}
        placeholder={t("Search name, city or race ID", "搜索赛事、城市或编号")}
        required={required}
        onFocus={/* Select the existing text for replacement. */ (e) => e.target.select()}
        onChange={/* Match exact selections while retaining partial search text. */ (e) => {
          const v = e.target.value;
          Q(v);
          const hit = rows.find(/* Accept an ID, title or fully qualified suggestion. */ (r) =>
            [r.id, r.title, r.title + " · " + r.id].includes(v),
          );
          if (hit || !v) {
            onChange(hit?.id || "");
            Q("");
          }
        }}
      />
      <datalist id={id}>
        {rows
          .filter(
            /** Match typed text against names, IDs and cities. */
            (r) =>
              !q ||
              [r.title, r.id, r.city]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase()),
          )
          .slice(0, 100)
          .map(/* Include an ID in each suggestion to distinguish same-name editions. */ (r) => (
            <option value={r.title + " · " + r.id} key={r.id}>
              {r.city}
            </option>
          ))}
      </datalist>
    </div>
  );
}
/** Score future races against the runner’s chosen constraints. */
export function Match() {
  const { t, lang, all, currency, me } = useApp();
  const [p, P] = useState({
    sport: me.profile?.sport || "",
    country: me.profile?.country || "",
    currency,
  });
  const [actual, A] = useState(p);
  const ranking = ranked(all, { ...actual, currency });
  return (
    <>
      <PageHead
        kicker={t("Race tools", "赛事工具")}
        title={t("Race Match", "赛事匹配")}
      >
        {t(
          "Tell us what matters for your next start line.",
          "选择你最看重的赛事条件。",
        )}
      </PageHead>
      <div className="workspace-layout">
        <form
          className="panel form-stack"
          onSubmit={/* Apply the draft preferences to the ranking. */ (e) => {
            e.preventDefault();
            A(p);
          }}
        >
          {[
            ["sport", t("Discipline", "项目"), sportOptions],
            ["country", t("Country", "国家"), countryOptions(all, lang)],
            ["format", t("Format", "形式"), formatOptions],
            ["difficulty", t("Difficulty", "难度"), difficultOptions],
          ].map(/* Render one categorical matching preference. */ ([k, l, opts]) => (
            <Field key={k} label={l}>
              <Select
                value={p[k]}
                onChange={/* Update the selected matching constraint. */ (v) => P({ ...p, [k]: v })}
                options={opts}
                placeholder={t("Any", "不限")}
              />
            </Field>
          ))}
          <Field label={t("Target month", "目标月份")}>
            <input
              type="month"
              value={p.month || ""}
              onChange={/* Record the target month for the next ranking. */ (e) => P({ ...p, month: e.target.value })}
            />
          </Field>
          <Field label={t("Maximum entry fee", "最高费用") + " · " + currency}>
            <input
              type="number"
              min="0"
              value={p.max || ""}
              onChange={/* Record the maximum entry fee in the selected currency. */ (e) => P({ ...p, max: e.target.value })}
            />
          </Field>
          <button className="btn primary">
            {t("Find matches", "查找匹配")}
          </button>
        </form>
        <section>
          <h2>{t("Your strongest matches", "最佳匹配")}</h2>
          {ranking.slice(0, 18).map(/* Show a ranked race with the reasons it earned its score. */ ({ r, score, reasons }) => (
            <div className="match-row" key={r.id}>
              <div className="scorepill">
                {score}
                <small>/100</small>
              </div>
              <div>
                <a className="bold" href={"/" + lang + "/events/" + r.id}>
                  {r.title}
                </a>
                <small>
                  {prettyDate(r.date, lang)} · {r.city}
                </small>
                <small>{reasons.join(" · ")}</small>
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
/** Edit athlete preferences and show upcoming reminders and subscribed changes. */
export function Passport() {
  const { t, me, reload, all, api, notify, lang, params, explainFeature } = useApp();
  const [p, P] = useState(me.profile || {});
  useEffect(/* Refresh the editable profile after server state changes. */ () => P(me.profile || {}), [me.profile]);
  const fields = p.alertFields || [
    "date",
    "endDate",
    "time",
    "price",
    "currency",
    "city",
    "venue",
    "status",
  ];
  /** Persist the runner’s profile, best times and alert preferences. */
  async function save(e) {
    e.preventDefault();
    try {
      await api("passport", { ...p, alertFields: fields });
      await reload();
      notify(t("Passport saved", "已保存"));
    } catch (e) {
      notify(e.message);
    }
  }
  const next = all.filter(
    /** Select saved races starting in the next seven days. */
    (r) =>
      me.favorites.some(/* Match a saved edition against the current race. */ (f) => f.race === r.id) &&
      r.date >= today() &&
      r.date <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10),
  );
  if (!me.signedIn) return (
    <section className="panel form-stack">
      <h1>{t("Runner passport", "跑者护照")}</h1>
      <p>{t("Sign in to save races, track personal bests and choose race alerts.", "登录以收藏赛事、记录个人最佳成绩和选择赛事提醒。")}</p>
      <a className="btn" target="_top" href={signInHref("/" + lang + "/passport")}>
        {emailAuth ? t("Continue with email", "使用邮箱登录") : t("Sign in", "登录")}
      </a>
    </section>
  );
  return (
    <>
      <PageHead title={t("Runner passport", "跑者护照")}>
        {t(
          "Your preferences, personal bests and race updates.",
          "你的偏好、个人最佳成绩和赛事动态。",
        )}
      </PageHead>
      <div className="two-col">
        <form className="panel form-stack" onSubmit={save}>
          <h2>{t("Runner profile", "跑者资料")}</h2>
          <Field label={t("Display name", "显示名称")}>
            <input
              value={p.name || ""}
              onChange={/* Update the runner's display name. */ (e) => P({ ...p, name: e.target.value })}
            />
          </Field>
          <Field label={t("Preferred discipline", "首选项目")}>
            <Select
              value={p.sport}
              onChange={/* Set the runner's preferred discipline. */ (v) => P({ ...p, sport: v })}
              options={sportOptions}
              placeholder={t("Any", "不限")}
            />
          </Field>
          <Field label={t("Preferred country", "首选国家")}>
            <Select
              value={p.country}
              onChange={/* Set the runner's preferred country. */ (v) => P({ ...p, country: v })}
              options={countryOptions(all, lang)}
              placeholder={t("Any", "不限")}
            />
          </Field>
          <h3>{t("Personal bests", "个人最佳成绩")}</h3>
          <div className="form-grid">
            {[
              ["pb5", "5K"],
              ["pb10", "10K"],
              ["pbHalf", "Half marathon"],
              ["pbFull", "Marathon"],
            ].map(/* Render a time entry for a personal-best distance. */ ([k, l]) => (
              <Field key={k} label={l}>
                <input
                  placeholder="hh:mm:ss"
                  value={p[k] || ""}
                  onChange={/* Update the draft personal best for this distance. */ (e) => P({ ...p, [k]: e.target.value })}
                />
              </Field>
            ))}
          </div>
          <h3>{t("In-app notifications", "应用内通知")}</h3>
          {[
            ["status", t("Registration", "报名状态")],
            ["date", t("Race dates", "赛事日期")],
            ["city", t("Location", "地点")],
            ["price", t("Price", "费用")],
          ].map(/* Group related event fields under one alert preference. */ ([k, l]) => {
            const group = {
              status: ["status"],
              date: ["date", "endDate", "time"],
              city: ["city", "venue"],
              price: ["price", "currency"],
            }[k];
            return (
              <label className="check-row" key={k}>
                <input
                  type="checkbox"
                  checked={fields.includes(k)}
                  onChange={/* Add or remove the group's fields from subscribed changes. */ (e) =>
                    P({
                      ...p,
                      alertFields: e.target.checked
                        ? [...new Set([...fields, ...group])]
                        : fields.filter(/* Keep alert fields belonging to other groups. */ (x) => !group.includes(x)),
                    })
                  }
                />
                {l}
              </label>
            );
          })}
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!p.reminders}
              onChange={/* Update the race-week reminder preference. */ (e) => P({ ...p, reminders: e.target.checked })}
            />
            {t("Race-week reminders", "比赛周提醒")}
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!p.emailAlerts}
              onChange={/* Show delivery availability before opting into mail; always allow opt-out. */ (e) => {
                if (e.target.checked && me.features?.mail === false) explainFeature("mail");
                else P({ ...p, emailAlerts: e.target.checked });
              }}
            />
            {t(
              "Email my signed-in address when delivery is connected",
              "邮件服务启用后，将更新发送至登录邮箱",
            )}
          </label>
          <button className="btn primary">
            {t("Save passport", "保存护照")}
          </button>
        </form>
        <section className="panel">
          <h2>{t("Race updates", "赛事动态")}</h2>
          {p.reminders &&
            next.map(/* Link a race-week reminder to its edition. */ (r) => (
              <p key={r.id}>
                <A to={"/events/" + r.id}>{r.title}</A>
                <br />
                {prettyDate(r.date, lang)}
              </p>
            ))}
          {me.notifications.map(/* Show an event change and its timestamp. */ (n, i) => (
            <p key={i}>
              <A to={"/events/" + n.race}>
                {all.find(/* Resolve the notification's race ID to a display title. */ (r) => r.id === n.race)?.title || n.race}
              </A>
              <br />
              {n.fields.join(", ")} · {prettyDate(n.created, lang)}
            </p>
          ))}
          {!me.notifications.length && !(p.reminders && next.length) && (
            <p>
              {t(
                "Turn on alerts for a saved race to see changes here.",
                "打开已收藏赛事的提醒后，变更将在这里显示。",
              )}
            </p>
          )}
          <A className="text-btn" to="/saved">
            {t("View saved races", "查看收藏赛事")}
          </A>
        </section>
      </div>
    </>
  );
}
