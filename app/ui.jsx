/* Shared race presentation, navigation, formatting and client-side data access. */
"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
  Check,
  Clock3,
  Search,
  X,
  Globe2,
  Layers,
  Compass,
  Menu,
  SlidersHorizontal,
  Flag,
  Grid2X2,
  AlignLeft,
  Route,
  Medal,
  Bell,
  Share2,
  Users,
  Building2,
  Database,
  Code2,
  Star,
  ShieldCheck,
  Mountain,
  Settings2,
  Map as MapIcon,
  Plus,
  Minus,
  LocateFixed,
  ExternalLink,
  Copy,
  FileText,
  Send,
  Download,
  RefreshCw,
  CheckCircle2,
  UserRound,
  List,
  Timer,
  Heart,
  PanelTop,
  ArrowLeftRight,
  Footprints,
  BookOpen,
  Mail,
  TriangleAlert,
} from "lucide-react";
import { prettyDate, poster, countryName, today } from "../lib/world/model";
const icons = {
  activity: Activity,
  external: ArrowUpRight,
  save: Bookmark,
  date: CalendarDays,
  left: ChevronLeft,
  right: ChevronRight,
  down: ChevronDown,
  pin: MapPin,
  check: Check,
  clock: Clock3,
  search: Search,
  x: X,
  globe: Globe2,
  layers: Layers,
  discover: Compass,
  menu: Menu,
  filters: SlidersHorizontal,
  flag: Flag,
  grid: Grid2X2,
  lines: AlignLeft,
  route: Route,
  medal: Medal,
  bell: Bell,
  share: Share2,
  users: Users,
  org: Building2,
  data: Database,
  code: Code2,
  star: Star,
  trust: ShieldCheck,
  mountain: Mountain,
  settings: Settings2,
  map: MapIcon,
  plus: Plus,
  minus: Minus,
  locate: LocateFixed,
  link: ExternalLink,
  copy: Copy,
  doc: FileText,
  send: Send,
  download: Download,
  refresh: RefreshCw,
  done: CheckCircle2,
  user: UserRound,
  list: List,
  timer: Timer,
  heart: Heart,
  panel: PanelTop,
  compare: ArrowLeftRight,
  shoe: Footprints,
  book: BookOpen,
  mail: Mail,
  report: TriangleAlert,
};
/** Render a named interface icon with consistent sizing and stroke width. */
export function Icon({ name, size = 18, ...props }) {
  const I = icons[name] || Compass;
  return <I size={size} strokeWidth={1.75} aria-hidden="true" {...props} />;
}
export const C = createContext(null);
/** Read the shared race application context. */
export const useApp = () => useContext(C);
/** Render an internal anchor that supports native browser navigation modifiers. */
export function A({ to, children, ...props }) {
  const { href, go } = useApp();
  return (
    <a
      href={href(to)}
      {...props}
      onClick={/* Use client navigation only for an unmodified primary click. */ (e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
/** Render the shared button style with an optional icon. */
export function Btn({ icon, children, tone = "", ...props }) {
  return (
    <button type="button" className={"btn " + tone} {...props}>
      {icon && <Icon name={icon} />} {children}
    </button>
  );
}
/** Associate a visible label with a form control. */
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
/** Render a select from primitive options or value–label pairs. */
export function Select({ value, onChange, options, placeholder, aria }) {
  return (
    <select
      aria-label={aria || placeholder}
      value={value || ""}
      onChange={/* Forward the selected option value. */ (e) => onChange(e.target.value)}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(/* Normalize an option into a value and its visible label. */ (o) => {
        const [v, t] = Array.isArray(o) ? o : [o, o];
        return (
          <option key={v} value={v}>
            {t}
          </option>
        );
      })}
    </select>
  );
}
/** Explain an empty result and offer the relevant next action. */
export function Empty({ title, detail, children }) {
  return (
    <section className="empty">
      <Icon name="flag" size={26} />
      <h3>{title}</h3>
      {detail && <p>{detail}</p>}
      {children}
    </section>
  );
}
/** Display registration availability using both text and color. */
export function Status({ value }) {
  const { t } = useApp();
  const names = {
    open: t("Open", "开放报名"),
    closed: t("Closed", "已关闭"),
    waitlist: t("Waitlist", "候补"),
    upcoming: t("Opens later", "即将开放"),
    unknown: t("Check entry", "查看报名"),
  };
  return (
    <span className={"status " + value}>
      <i />
      {names[value] || names.unknown}
    </span>
  );
}
/** Select and label original poster artwork for a race edition. */
export function Cover({ r, hero = false }) {
  let art = poster(r);
  if (r.id === "rsu-129258") art = "sunrise";
  if (r.title === "Run Run Rudolph") art = "blue";
  const name = r.title
    .replace(/^\d{4}\s+/, "")
    .replace(/\s+(presented by|sponsored by|powered by)\b.*/i, "");
  return (
    <div
      aria-hidden="true"
      style={{
        viewTransitionName:
          "poster-" + String(r.id).replace(/[^a-zA-Z0-9_-]/g, "-"),
      }}
      className={"cover " + art + (hero ? " hero-cover" : "")}
    >
      <img src={"/posters/" + art + ".webp"} alt="" />
      <b>{name.length > 42 ? r.distances || r.sport : name}</b>
    </div>
  );
}
/** Render the race summary, source status and independent save control. */
export function Card({ r, compact = false }) {
  const { lang, t, saved, toggle } = useApp();
  return (
    <article className={"race-card " + (compact ? "compact" : "")}>
      <A className="card-link" to={"/events/" + r.id}>
        <div className="card-copy">
          <div className="card-time">
            {r.time ? (
              <>
                <Icon name="clock" size={14} />
                {r.time}
              </>
            ) : (
              <>
                <Icon name="date" size={14} />
                {prettyDate(r.date, lang, { month: "short", day: "numeric" })}
              </>
            )}
          </div>
          <h3>{lang === "zh" ? r.titleZh || r.title : r.title}</h3>
          {r.host && (
            <div className="host">
              {t("By", "主办方")} {r.host}
            </div>
          )}
          <div className="location">
            <Icon name="pin" size={15} />
            {[
              r.venue || r.city,
              r.venue ? r.city : r.region || countryName(r.country, lang),
            ]
              .filter(Boolean)
              .join(", ")}
          </div>
          <div className="badges">
            <span className="tag">
              {(r.distances || r.sport).split(",").slice(0, 2).join(" · ")}
            </span>
            <Status value={r.status} />
          </div>
        </div>
        <Cover r={r} />
      </A>
      <button
        className={"card-save icon-btn " + (saved(r.id) ? "marked" : "")}
        aria-label={
          saved(r.id)
            ? t("Remove saved race", "取消收藏")
            : t("Save race", "收藏赛事")
        }
        onClick={/* Toggle the saved state without following the card link. */ () => toggle(r)}
      >
        <Icon name="save" size={16} />
      </button>
    </article>
  );
}
/** Build a month grid with selectable dates and marks for race days. */
export function MonthGrid({ rows, value, onDate, selected, lang, t }) {
  const [month, setMonth] = useState((value || today()).slice(0, 7));
  useEffect(/* Move the grid to the month containing the incoming date. */ () => {
    if (value) setMonth(value.slice(0, 7));
  }, [value]);
  const start = new Date(month + "-01T12:00:00Z"),
    offset = (start.getUTCDay() + 6) % 7,
    total = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
    ).getUTCDate();
  const days = new Set(rows.map(/* Collect the dates that need a race-day marker. */ (r) => r.date));
  /** Shift the calendar by a number of whole months. */
  function move(step) {
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() + step);
    setMonth(d.toISOString().slice(0, 7));
  }
  return (
    <section className="month-box">
      <div className="month-top">
        <strong>
          {prettyDate(month + "-01", lang, { month: "long", year: "numeric" })}
        </strong>
        <div>
          <button
            className="icon-btn"
            aria-label={t("Previous month", "上个月")}
            onClick={/* Show the previous month. */ () => move(-1)}
          >
            <Icon name="left" size={16} />
          </button>
          <button
            className="icon-btn"
            aria-label={t("Next month", "下个月")}
            onClick={/* Show the next month. */ () => move(1)}
          >
            <Icon name="right" size={16} />
          </button>
        </div>
      </div>
      <div className="month-grid">
        {(lang === "zh" ? "一二三四五六日" : "MTWTFSS")
          .split("")
          .map(/* Label the weekday columns in the active language. */ (d, i) => (
            <small key={"w" + i}>{d}</small>
          ))}
        {Array.from({ length: offset }, /* Pad the grid before the first day of the month. */ (_, i) => (
          <span key={"b" + i} />
        ))}
        {Array.from({ length: total }, /* Render a numbered day with selection, today and race indicators. */ (_, i) => {
          const day = month + "-" + String(i + 1).padStart(2, "0");
          return (
            <button
              className={
                (day === today() ? "today " : "") +
                (selected === day ? "chosen" : "")
              }
              key={day}
              onClick={/* Send the selected ISO day to the parent view. */ () => onDate(day)}
              aria-label={
                prettyDate(day, lang) +
                (days.has(day) ? " • " + t("Race day", "比赛日") : "")
              }
            >
              {i + 1}
              {days.has(day) && <i />}
            </button>
          );
        })}
      </div>
    </section>
  );
}
/** Present an accessible native modal and restore focus on dismissal. */
export function Dialog({ title, close, children }) {
  const ref = React.useRef(null);
  useEffect(/* Open the modal and capture the previously focused element. */ () => {
    const d = ref.current,
      prev = document.activeElement;
    d.showModal();
    return /* Close the native dialog and restore keyboard focus. */ () => {
      d.close();
      prev?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={/* Delegate Escape dismissal to the parent. */ (e) => {
        e.preventDefault();
        close();
      }}
      onClick={/* Dismiss only a click on the dialog backdrop. */ (e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogbox">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={close}>
            <Icon name="x" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
/** Render a page title with optional back navigation and introductory text. */
export function PageHead({ back, kicker, title, children }) {
  const { t } = useApp();
  return (
    <div className="page-head">
      {back && (
        <A className="back" to={back}>
          <Icon name="left" size={15} />
          {t("Race calendar", "赛事日历")}
        </A>
      )}
      {kicker && <div className="kicker">{kicker}</div>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
/** Download a generated browser blob and schedule its cleanup. */
export function dl(name, body, type) {
  const link = document.createElement("a"),
    url = URL.createObjectURL(new Blob([body], { type }));
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(/* Release the temporary object URL after the download starts. */ () => URL.revokeObjectURL(url), 2000);
}
/** Export the edition as an all-day iCalendar event with an exclusive end date. */
export function calendarFile(r) {
  /** Escape text delimiters and line breaks for iCalendar properties. */
  const escape = (x) =>
    String(x || "")
      .replaceAll("\\", "\\\\")
      .replaceAll("\n", "\\n")
      .replaceAll(",", "\\,")
      .replaceAll(";", "\\;");
  const end = new Date((r.endDate || r.date) + "T12:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  dl(
    r.id + ".ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//WorldEndurance//Events//EN",
      "BEGIN:VEVENT",
      "UID:" + r.id + "@worldendurance",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
        "Z",
      "DTSTART;VALUE=DATE:" + r.date.replaceAll("-", ""),
      "DTEND;VALUE=DATE:" + end.toISOString().slice(0, 10).replaceAll("-", ""),
      "SUMMARY:" + escape(r.title),
      "LOCATION:" + escape([r.venue, r.city].filter(Boolean).join(", ")),
      "DESCRIPTION:" +
        escape([r.time, r.description, r.url].filter(Boolean).join("\n")),
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n"),
    "text/calendar",
  );
}
