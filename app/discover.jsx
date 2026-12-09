/* Runner discovery screens with list, map and calendar views. */
"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  A,
  Btn,
  Card,
  Dialog,
  Empty,
  Field,
  Icon,
  MonthGrid,
  PageHead,
  Select,
  useApp,
} from "./ui";
import {
  prettyDate,
  filtered,
  countryName,
  today,
  sports,
  rateDate,
} from "../lib/world/model";
export const sportOptions = ["Marathon", "Half marathon", ...sports];
export const formatOptions = ["In person", "Virtual", "Hybrid"];
export const difficultOptions = ["Easy", "Moderate", "Hard", "Extreme"];
/** Build localized country options from the countries represented in the catalog. */
export function countryOptions(rows, lang) {
  return [...new Set(rows.map(/* Extract the record's country code. */ (r) => r.country).filter(Boolean))]
    .map(/* Pair an ISO country code with its localized name. */ (c) => [c, countryName(c, lang)])
    .sort(/* Sort countries by their displayed names. */ (a, b) => a[1].localeCompare(b[1]));
}
/** Present a select control as a compact filter button. */
function Chip({ icon, label, children, active }) {
  return (
    <label className={"chip " + (active ? "active" : "")}>
      {icon && <Icon name={icon} size={15} />}
      <span>{label}</span>
      <Icon name="down" size={13} />
      {children}
    </label>
  );
}
/** Browse races using the same filters across list, timeline, calendar and atlas views. */
export function Discovery({
  past = false,
  savedOnly = false,
  map = false,
  initialFilters = {},
}) {
  const { all, lang, t, go, currency, saved, profile } = useApp();
  const defaultPlace =
    !past && !savedOnly && !map && !Object.keys(initialFilters).length
      ? "Charlotte"
      : "";
  const [f, setF] = useState({
    place: defaultPlace,
    period: past ? "past" : savedOnly || map ? "all" : "upcoming",
    ...initialFilters,
  });
  const [view, setView] = useState(initialFilters.view || "Timeline"),
    [panel, setPanel] = useState(""),
    [limit, setLimit] = useState(12),
    [placeQ, setPlaceQ] = useState(""),
    [draft, setDraft] = useState(f);
  const base = savedOnly ? all.filter(/* Keep races saved by this runner. */ (r) => saved(r.id)) : all;
  const results = useMemo(
    /** Recompute results for the current filters and display currency. */
    () => filtered(base, { ...f, currency }),
    [base, f, currency],
  );
  const summary = t("races", "场赛事");
  const cities = [...new Set(all.map(/* Collect city names for the location picker. */ (r) => r.city).filter(Boolean))].sort();
  const countries = countryOptions(all, lang);
  const geo = all.find(/* Find regional context for the selected place. */ (r) => r.city === f.place || r.region === f.place);
  /** Apply filter changes, reset pagination and synchronize the URL. */
  function patch(keys) {
    const next = { ...f, ...keys };
    setF(next);
    setLimit(12);
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) params.set(k, v);
    params.set("view", view);
    history.replaceState({}, "", location.pathname + "?" + params);
  }
  const groups = {};
  for (const r of results.slice(0, limit)) (groups[r.date] ??= []).push(r);
  const title = past
    ? t("Past races", "往届赛事")
    : savedOnly
      ? t("Saved races", "已收藏赛事")
      : map
        ? t("Race atlas", "赛事地图")
        : f.place
          ? countries.find(/* Resolve a country selection to its label. */ (c) => c[0] === f.place)?.[1] || f.place
          : t("Worldwide", "全球");
  const dateFilter = f.from === f.to && f.from;
  /** Restrict both date boundaries to the selected day. */
  const selectedDate = (day) => patch({ from: day, to: day, period: "all" });
  /** Restore the default filters for the current view. */
  const clear = () =>
    patch(
      Object.fromEntries(
        Object.keys({ ...f, place: "", period: "" }).map(/* Clear each field, retaining the appropriate default date scope. */ (k) => [
          k,
          k === "period"
            ? past
              ? "past"
              : map || savedOnly
                ? "all"
                : "upcoming"
            : "",
        ]),
      ),
    );
  /** Copy active filters into a draft before opening the dialog. */
  function openFilters() {
    setDraft(f);
    setPanel("filters");
  }
  /** Translate a date preset into catalog bounds. */
  function setPeriod(v) {
    const now = new Date(today() + "T12:00:00Z");
    /** Format a preset boundary as an ISO calendar date. */
    const dt = (n) => n.toISOString().slice(0, 10);
    const end = new Date(now);
    const start = new Date(now);
    if (v === "30" || v === "90") {
      end.setUTCDate(end.getUTCDate() + Number(v));
      patch({ from: dt(now), to: dt(end), period: "upcoming" });
    } else if (v === "month" || v === "next" || v === "year") {
      start.setUTCDate(1);
      if (v === "next") start.setUTCMonth(start.getUTCMonth() + 1);
      if (v === "year") start.setUTCMonth(0);
      end.setTime(start.valueOf());
      if (v === "year") end.setUTCFullYear(end.getUTCFullYear() + 1);
      else end.setUTCMonth(end.getUTCMonth() + 1);
      end.setUTCDate(0);
      patch({ from: dt(start), to: dt(end), period: "all" });
    } else patch({ period: v, from: "", to: "" });
  }
  const geographic = (
    <button className="place-title" onClick={/* Open the location picker. */ () => setPanel("place")}>
      <h1>{title}</h1>
      <span>
        <Icon name="down" size={21} />
      </span>
    </button>
  );
  return (
    <>
      <div className="intro">
        <div className="eyebrow">
          <span className="accent-rule" />
          {t("Race calendar", "赛事日历")}
        </div>
        {!past && !savedOnly && !map ? geographic : <h1>{title}</h1>}
        <div className="intro-sub">
          <Icon name={geo ? "pin" : "globe"} size={16} />
          {geo
            ? [
                geo.region === "NC"
                  ? t("North Carolina", "北卡罗来纳州")
                  : geo.region,
                countryName(geo.country, lang),
              ]
                .filter(Boolean)
                .join(", ")
            : savedOnly
              ? t("Your personal race shortlist", "你的赛事收藏")
              : past
                ? t("Results, ratings and runner reviews", "赛事评分与跑者评论")
                : t("Endurance events around the world", "探索全球耐力赛事")}
        </div>
      </div>
      <div className="filterbar">
        <label className="searchbox">
          <Icon name="search" size={17} />
          <input
            aria-label={t("Search races", "搜索赛事")}
            placeholder={t("Search races", "搜索赛事")}
            value={f.q || ""}
            onChange={/* Apply the typed search query. */ (e) => patch({ q: e.target.value })}
          />
          {f.q && (
            <button onClick={/* Clear the keyword search. */ () => patch({ q: "" })} aria-label="Clear search">
              ×
            </button>
          )}
        </label>
        <Chip
          icon="date"
          label={
            dateFilter
              ? prettyDate(dateFilter, lang, { month: "short", day: "numeric" })
              : f.from || f.to
                ? t("Date range", "日期范围")
                : f.period === "past"
                  ? t("Finished", "已结束")
                  : f.period === "all"
                    ? t("All dates", "全部日期")
                    : t("Upcoming", "即将举行")
          }
        >
          <select
            aria-label="Date range"
            value=""
            onChange={/* Apply the selected time preset. */ (e) => setPeriod(e.target.value)}
          >
            <option value="" disabled>
              {t("When", "日期")}
            </option>
            {[
              ["upcoming", t("Upcoming", "即将举行")],
              ["month", t("This month", "本月")],
              ["next", t("Next month", "下月")],
              ["30", t("Next 30 days", "未来30天")],
              ["90", t("Next 90 days", "未来90天")],
              ["year", t("This year", "今年")],
              ["past", t("Finished", "已结束")],
              ["all", t("All dates", "全部日期")],
            ].map(/* Render a date-scope option. */ ([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Chip>
        <Chip label={f.distance || t("Distance", "距离")} active={f.distance}>
          <Select
            aria="Distance"
            value={f.distance}
            onChange={/* Apply a race distance filter. */ (distance) => patch({ distance })}
            placeholder={t("All distances", "全部距离")}
            options={["5K", "10K", "Half", "Marathon", "50K", "100K", "100 mi"]}
          />
        </Chip>
        <Chip label={f.sport || t("All sports", "所有项目")} active={f.sport}>
          <Select
            aria="Sport"
            value={f.sport}
            onChange={/* Apply a discipline filter. */ (sport) => patch({ sport })}
            placeholder={t("All sports", "所有项目")}
            options={sportOptions}
          />
        </Chip>
        <Btn icon="filters" onClick={openFilters}>
          {t("Filters", "筛选")}
        </Btn>
        {(f.q ||
          f.sport ||
          f.distance ||
          f.from ||
          f.country ||
          f.status ||
          f.format ||
          f.min ||
          f.max ||
          f.difficulty ||
          f.cert ||
          f.course ||
          f.altitude) && (
          <button className="text-btn small" onClick={clear}>
            {t("Reset", "重置")}
          </button>
        )}
      </div>
      {map ? (
        <Atlas rows={results} />
      ) : (
        <div className="discovery-layout">
          <main className="feed">
            <div className="sectionbar">
              <h2>
                {past
                  ? t("Race archive", "赛事档案")
                  : savedOnly
                    ? t("Your collection", "我的收藏")
                    : t("Race lineup", "赛事列表")}{" "}
                <span>{results.length}</span>
              </h2>
              <div className="seg">
                {[
                  ["Timeline", "lines"],
                  ["List", "list"],
                  ["Calendar", "date"],
                ].map(/* Render a view switch with its current selection. */ ([v, i]) => (
                  <button
                    title={v}
                    aria-label={v}
                    aria-pressed={view === v}
                    key={v}
                    className={view === v ? "on" : ""}
                    onClick={/* Switch the display and retain that view in the shared URL. */ () => {
                      setView(v);
                      const u = new URL(location.href);
                      u.searchParams.set("view", v);
                      history.replaceState({}, "", u);
                    }}
                  >
                    <Icon name={i} size={15} />
                    <span>
                      {v === "List"
                        ? t("List", "列表")
                        : v === "Timeline"
                          ? t("Timeline", "时间线")
                          : t("Calendar", "日历")}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            {view === "Calendar" && (
              <div className="full-cal">
                <MonthGrid
                  rows={filtered(base, { ...f, from: "", to: "", currency })}
                  value={f.from || results[0]?.date || today()}
                  onDate={selectedDate}
                  selected={dateFilter}
                  lang={lang}
                  t={t}
                />
              </div>
            )}
            {!results.length ? (
              <Empty
                title={t("No races here yet", "暂无赛事")}
                detail={
                  savedOnly
                    ? t(
                        "Save a race with the bookmark on its card.",
                        "点击赛事卡片上的书签收藏。",
                      )
                    : t(
                        "Try another city, distance or date.",
                        "试试其他城市、距离或日期。",
                      )
                }
              >
                <Btn onClick={savedOnly ? /* Return to discovery from an empty saved list. */ () => go("/") : clear}>
                  {savedOnly
                    ? t("Discover races", "探索赛事")
                    : t("Show all races", "显示所有赛事")}
                </Btn>
              </Empty>
            ) : (
              Object.entries(groups).map(/* Group the displayed editions under their race date. */ ([date, rs]) => (
                <section
                  className={
                    "date-group " + (view === "List" ? "list-mode" : "")
                  }
                  key={date}
                >
                  <div className="date-rail">
                    <strong>
                      {prettyDate(date, lang, {
                        month: "short",
                        day: "numeric",
                      })}
                    </strong>
                    <span>{prettyDate(date, lang, { weekday: "long" })}</span>
                    <i />
                  </div>
                  <div className="day-cards">
                    {rs.map(/* Render an edition in the active compact or timeline layout. */ (r) => (
                      <Card key={r.id} r={r} compact={view === "List"} />
                    ))}
                  </div>
                </section>
              ))
            )}
            {results.length > limit && (
              <Btn onClick={/* Display another page of twelve matches. */ () => setLimit(limit + 12)}>
                {t("Show more races", "加载更多赛事")}
              </Btn>
            )}
          </main>
          <aside className="side-rail">
            <MonthGrid
              rows={filtered(base, { ...f, from: "", to: "", currency })}
              value={f.from || results[0]?.date || today()}
              onDate={selectedDate}
              selected={dateFilter}
              lang={lang}
              t={t}
            />
            <A to="/events/map" className="map-promo">
              <div className="map-art">
                <img alt="" src="/atlas-preview.svg" />
                <span className="floating-pin p1" />
                <span className="floating-pin p2" />
                <span className="floating-pin p3" />
              </div>
              <div className="promo-copy">
                <div>
                  <small>{t("Explore", "探索")}</small>
                  <h3>{t("Race atlas", "赛事地图")}</h3>
                </div>
                <span className="round-launch">
                  <Icon name="external" />
                </span>
              </div>
            </A>
            <A to="/events/recommend" className="toolrow">
              <span className="tool-icon">
                <Icon name="discover" />
              </span>
              <span>
                <b>{t("Race Match", "赛事匹配")}</b>
                <small>
                  {t("Find a race that fits you", "寻找适合你的赛事")}
                </small>
              </span>
              <Icon name="right" size={16} />
            </A>
          </aside>
        </div>
      )}
      {panel === "place" && (
        <Dialog
          title={t("Choose a location", "选择地点")}
          close={/* Dismiss the location picker. */ () => setPanel("")}
        >
          <label className="searchbox wide">
            <Icon name="search" />
            <input
              autoFocus
              placeholder={t("Search cities or countries", "搜索城市或国家")}
              value={placeQ}
              onChange={/* Filter the location suggestions as the runner types. */ (e) => setPlaceQ(e.target.value)}
            />
          </label>
          <div className="place-list">
            {[
              ["", t("Worldwide", "全球")],
              ...cities.map(/* Use the same city name for its value and label. */ (c) => [c, c]),
              ...countries,
            ]
              .filter(
                /** Keep locations whose names match the query. */
                ([v, l]) =>
                  !placeQ || l.toLowerCase().includes(placeQ.toLowerCase()),
              )
              .map(/* Display a selectable location and mark the current one. */ ([v, l]) => (
                <button
                  key={v}
                  onClick={/* Apply the new place and close the picker. */ () => {
                    patch({ place: v, country: "" });
                    setPanel("");
                    setPlaceQ("");
                  }}
                >
                  <Icon name={v ? "pin" : "globe"} />
                  {l}
                  {f.place === v && <Icon name="check" />}
                </button>
              ))}
          </div>
        </Dialog>
      )}
      {panel === "filters" && (
        <Dialog
          title={t("Filter races", "筛选赛事")}
          close={/* Dismiss the advanced filter draft. */ () => setPanel("")}
        >
          <div className="form-grid">
            {[
              ["country", t("Country", "国家"), countries],
              [
                "course",
                t("Course", "赛道"),
                ["Road", "Trail", "Mixed", "Track", "Mountain", "Other"],
              ],
              ["difficulty", t("Difficulty", "难度"), difficultOptions],
              [
                "status",
                t("Registration", "报名状态"),
                [
                  ["open", t("Open", "开放")],
                  ["closed", t("Closed", "关闭")],
                  ["waitlist", t("Waitlist", "候补")],
                  ["unknown", t("Unconfirmed", "待确认")],
                ],
              ],
              ["format", t("Format", "形式"), formatOptions],
              [
                "sort",
                t("Sort", "排序"),
                [
                  ["date", t("Start date", "开始日期")],
                  ["latest", t("Latest date", "最近日期")],
                  ["name", t("Name", "赛事名称")],
                  ["rated", t("Top rated", "最高评分")],
                ],
              ],
            ].map(/* Render an advanced filter with predefined choices. */ ([k, l, opts]) => (
              <Field label={l} key={k}>
                <Select
                  placeholder={t("Any", "不限")}
                  value={draft[k]}
                  onChange={/* Update a categorical filter in the draft. */ (v) => setDraft({ ...draft, [k]: v })}
                  options={opts}
                />
              </Field>
            ))}
            {[
              ["from", t("Start date", "开始日期"), "date"],
              ["to", t("End date", "结束日期"), "date"],
              ["min", t("Min fee", "最低费用") + " · " + currency, "number"],
              ["max", t("Max fee", "最高费用") + " · " + currency, "number"],
              ["cert", t("Certification", "认证"), "text"],
              ["altitude", t("Max altitude (m)", "最高海拔（米）"), "number"],
            ].map(/* Render a date, numerical or text filter input. */ ([k, l, type]) => (
              <Field key={k} label={l}>
                <input
                  type={type}
                  value={draft[k] || ""}
                  onChange={/* Store this typed filter value in the draft. */ (e) => setDraft({ ...draft, [k]: e.target.value })}
                />
              </Field>
            ))}
          </div>
          <button
            className="btn primary wide"
            onClick={/* Apply advanced filters and reconcile a changed country with the place selection. */ () => {
              patch({
                ...draft,
                place:
                  draft.country && draft.country !== f.country
                    ? ""
                    : draft.place,
              });
              setPanel("");
            }}
          >
            {t("Show results", "显示结果")}
          </button>
        </Dialog>
      )}
    </>
  );
}
/** Draw geocoded races, grouped markers and their matching result list. */
export function Atlas({ rows }) {
  const { t, lang } = useApp();
  const [land, setLand] = useState([]),
    [sel, setSel] = useState(""),
    [z, setZ] = useState(1),
    [center, setCenter] = useState([180, 86]),
    [density, D] = useState(false);
  const drag = React.useRef(null);
  useEffect(/* Load the offline country boundaries once. */ () => {
    fetch("/world-map.json")
      .then(/* Decode the country geometry from JSON. */ (r) => r.json())
      .then(setLand)
      .catch(/* Keep race points available if the basemap cannot load. */ () => {});
  }, []);
  const groups = {};
  for (const r of rows)
    if (Number.isFinite(r.lat) && Number.isFinite(r.lon)) {
      const k = r.lat.toFixed(2) + "," + r.lon.toFixed(2);
      (groups[k] ??= []).push(r);
    }
  const width = 360 / z,
    height = 166 / z;
  const x = center[0] - width / 2,
    y = center[1] - height / 2;
  const items = sel
    ? groups[sel] || []
    : rows.filter(/* Include only records with both coordinates. */ (r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
  /** Clamp the map center to the current zoomed viewport. */
  const move = (cx, cy) =>
    setCenter([
      Math.max(width / 2, Math.min(360 - width / 2, cx)),
      Math.max(height / 2, Math.min(180 - height / 2, cy)),
    ]);
  return (
    <div className="atlas">
      <div className="sectionbar">
        <h2>
          {items.length} {t("mapped races", "场已定位赛事")}
        </h2>
        <div className="seg">
          <button className={!density ? "on" : ""} onClick={/* Show individual race locations. */ () => D(false)}>
            {t("Points", "标记")}
          </button>
          <button className={density ? "on" : ""} onClick={/* Size markers by the number of races at each location. */ () => D(true)}>
            {t("Density", "密度")}
          </button>
        </div>
      </div>
      <div className="atlas-canvas">
        <svg
          aria-label={t("Interactive world race map", "交互式赛事地图")}
          viewBox={[x, y, width, height].join(" ")}
          onPointerDown={/* Start dragging the map when the pointer misses a marker. */ (e) => {
            if (e.target.closest("[role=button]")) return;
            drag.current = [e.clientX, e.clientY, ...center];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={/* Translate the map center by the drag distance at the current zoom. */ (e) => {
            if (!drag.current) return;
            const [sx, sy, cx, cy] = drag.current;
            const scale = width / e.currentTarget.getBoundingClientRect().width;
            move(cx - (e.clientX - sx) * scale, cy - (e.clientY - sy) * scale);
          }}
          onPointerUp={/* End the active drag. */ () => {
            drag.current = null;
          }}
          onPointerCancel={/* Clear the drag when the pointer interaction is canceled. */ () => {
            drag.current = null;
          }}
        >
          {land.map(/* Draw a country from its projected path. */ (p, i) => (
            <path key={i} d={p.d} fillRule="evenodd" />
          ))}
          {Object.entries(groups).map(/* Size and label one marker for a group of co-located records. */ ([k, g]) => {
            const r = g[0],
              rad =
                (density ? Math.min(12, 3 + Math.sqrt(g.length) * 2) : 3.0) /
                Math.sqrt(z);
            return (
              <g
                role="button"
                tabIndex={0}
                aria-label={r.city + " · " + g.length}
                key={k}
                onClick={/* Toggle the selected location. */ () => setSel(k === sel ? "" : k)}
                onKeyDown={/* Select the focused location using Enter or Space. */ (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSel(k);
                  }
                }}
              >
                <title>
                  {r.city} · {g.length}
                </title>
                <circle
                  cx={r.lon + 180}
                  cy={90 - r.lat}
                  r={rad * 1.65}
                  fill={density ? "#ff775979" : "transparent"}
                />
                <circle
                  cx={r.lon + 180}
                  cy={90 - r.lat}
                  r={rad}
                  fill={sel === k ? "#122c34" : "#e3583a"}
                  stroke="white"
                  strokeWidth={0.7 / z}
                />
              </g>
            );
          })}
        </svg>
        <div className="map-controls">
          <Btn
            icon="plus"
            aria-label="Zoom in"
            onClick={/* Zoom in within the supported range. */ () => setZ(Math.min(12, z * 1.7))}
          />
          <Btn
            icon="minus"
            aria-label="Zoom out"
            onClick={/* Zoom out and recenter at the world extent. */ () => {
              setZ(Math.max(1, z / 1.7));
              if (z < 2) setCenter([180, 86]);
            }}
          />
          <Btn
            icon="locate"
            aria-label="Reset map"
            onClick={/* Restore the full atlas and clear marker selection. */ () => {
              setZ(1);
              setCenter([180, 86]);
              setSel("");
            }}
          />
        </div>
        <small>
          Natural Earth · {t("City locations approximate", "城市位置为近似值")}
        </small>
      </div>
      {sel && (
        <button className="text-btn" onClick={/* Display all mapped races again. */ () => setSel("")}>
          {t("Show all mapped races", "显示所有地图赛事")}
        </button>
      )}
      <div className="atlas-results">
        {items.map(/* Link a mapped edition with its location and race date. */ (r) => (
          <A key={r.id} to={"/events/" + r.id}>
            <Icon name="pin" />
            <div>
              <b>{r.title}</b>
              <small>
                {r.city} · {prettyDate(r.date, lang)}
              </small>
            </div>
          </A>
        ))}
      </div>
    </div>
  );
}
