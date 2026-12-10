/* Resolve routes and compose the shared navigation, language controls and application state. */
"use client";
import React, { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { emailAuth, signInHref } from "../lib/auth-links";
import seed from "../lib/world/catalog.json";
import { currencies } from "../lib/world/model";
import { A, Btn, C, Dialog, Icon, Select, useApp } from "./ui";
import { Discovery } from "./discover";
import { Compare, Detail, Match, Passport } from "./athlete";
import { Organizer, Admin } from "./workspace";
import { FeatureNotice, UnavailablePage } from "./availability";
import { Info } from "./info";
import { RunnerLogin } from "./runner-login";
const guest = {
  signedIn: false,
  admin: false,
  favorites: [],
  notifications: [],
  requests: [],
  profile: {},
};
/** Strip locale prefixes and normalize a page path for route matching. */
const norm = (path) =>
  path.replace(/^\/(en|zh|cn)(?=\/|$)/, "").replace(/\/$/, "") || "/";
/** Translate incoming legacy search keys into the calendar’s filter state. */
function initFilter(params) {
  const aliases = {
    keyword: "q",
    type: "sport",
    event_type: "sport",
    course_type: "course",
    start_date: "from",
    end_date: "to",
    price_min: "min",
    price_max: "max",
    registration_status: "status",
    event_format: "format",
    certification: "cert",
    altitude_max: "altitude",
    date_scope: "period",
  };
  const obj = {};
  for (const [k, v] of params) {
    const key = aliases[k] || k;
    if (
      [
        "place",
        "country",
        "sport",
        "q",
        "distance",
        "course",
        "from",
        "to",
        "min",
        "max",
        "status",
        "format",
        "cert",
        "altitude",
        "period",
        "month",
        "difficulty",
        "sort",
        "view",
      ].includes(key)
    )
      obj[key] = v;
  }
  const types = {
    marathon: "Marathon",
    half_marathon: "Half marathon",
    trail: "Trail",
    ultra: "Ultra",
    triathlon: "Triathlon",
    cycling: "Cycling",
  };
  if (types[obj.sport]) obj.sport = types[obj.sport];
  return obj;
}
/** Link the WorldEndurance wordmark to the current-language homepage. */
function Logo() {
  return (
    <A to="/" className="brand">
      <img src="/favicon.svg" alt="" />
      <b>
        World<span>Endurance</span>
      </b>
    </A>
  );
}
/** Select the application screen and build its shared navigation and footer. */
function Shell({ path }) {
  const {
    lang,
    t,
    all,
    me,
    go,
    params,
    href,
    currency,
    setCurrency,
    changeLanguage,
    notify,
    navkey,
  } = useApp();
  const [menu, M] = useState(false);
  useEffect(/* Close the mobile menu after navigation. */ () => M(false), [navkey]);
  /** End the email session and keep recoverable provider errors inside the runner interface. */
  async function signOut(event) {
    event.preventDefault();
    try {
      const response = await fetch("/api/auth/signout", { method: "POST", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("unavailable");
      window.location.assign("/" + lang);
    } catch {
      notify(t("Sign-out is temporarily unavailable. Please try again.", "退出登录暂不可用，请稍后再试。"));
    }
  }
  const nav = [
    ["/", t("Discover", "探索"), "discover"],
    ["/saved", t("Saved", "收藏"), "save"],
    ["/events/map", t("Atlas", "地图"), "map"],
  ];
  const foot = [
    [
      t("Explore", "探索"),
      [
        ["/search", t("Race calendar", "赛事日历")],
        ["/events/past", t("Past races & reviews", "过往赛事与评论")],
        ["/events/map", t("Global race atlas", "全球赛事地图")],
        ["/events/compare", t("Compare races", "赛事对比")],
        ["/events/recommend", t("Race Match", "赛事匹配")],
      ],
    ],
    [
      t("Platform", "平台"),
      [
        ["/organizers", t("For organizers", "主办方专区")],
        ["/organizer", t("Organizer center", "主办方中心")],
        ["/data", t("Data partnerships", "数据合作")],
        ["/data/api", t("Partner API", "合作接口")],
        ["/passport", t("Runner passport", "跑者护照")],
      ],
    ],
    [
      t("Company", "公司"),
      [
        ["/mission", t("Mission", "使命")],
        ["/about", t("About", "关于")],
        ["/opportunity", t("Careers", "招聘")],
        ["/open-source", t("Credits", "鸣谢")],
        ["/copyright", t("Copyright", "版权")],
        ["/coverage", t("Launch readiness", "上线准备")],
      ],
    ],
  ];
  const filters = initFilter(params);
  let screen;
  if (
    path === "/" ||
    path === "/search" ||
    path === "/events" ||
    path === "/calendar"
  )
    screen = (
      <Discovery
        initialFilters={
          path === "/" ? filters : { period: "upcoming", ...filters }
        }
      />
    );
  else if (path === "/saved")
    screen = <Discovery savedOnly initialFilters={filters} />;
  else if (path === "/events/past")
    screen = <Discovery past initialFilters={filters} />;
  else if (path === "/events/map")
    screen = <Discovery map initialFilters={filters} />;
  else if (path === "/events/compare") screen = <Compare />;
  else if (path === "/events/recommend") screen = <Match />;
  else if (/^\/events\/[^/]+$/.test(path)) {
    try {
      screen = <Detail id={decodeURIComponent(path.slice(8))} />;
    } catch {
      screen = <UnavailablePage kind="race" />;
    }
  }
  else if (emailAuth && ["/login", "/register"].includes(path)) screen = <RunnerLogin />;
  else if (["/passport", "/login", "/register", "/profile"].includes(path))
    screen = <Passport />;
  else if (path === "/organizer" || path === "/organizer/certification")
    screen = (
      <Organizer
        mode={path === "/organizer/certification" ? "verification" : undefined}
      />
    );
  else if (["/organizer/billing", "/organizer/campaigns", "/organizer/promotion"].includes(path))
    screen = <UnavailablePage kind="organizer" />;
  else if (path === "/partner/request")
    screen = <Organizer org={false} mode="partner" />;
  else if (path === "/copyright/request")
    screen = <Organizer org={false} mode="copyright" />;
  else if (path === "/admin") screen = <Admin />;
  else screen = <Info path={path} />;
  return (
    <>
      <header className="mast">
        <div className="mast-inner">
          <Logo />
          <nav>
            {nav.map(/* Render a primary navigation link with its active state. */ ([url, title, icon]) => (
              <A
                key={url}
                to={url}
                className={
                  path === url || (url === "/" && path === "/search")
                    ? "current"
                    : ""
                }
              >
                <Icon name={icon} size={16} />
                {title}
              </A>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className="icon-btn header-search"
              aria-label="Search"
              onClick={/* Go to discovery and focus the race search field. */ () => {
                go("/search");
                setTimeout(
                  /** Focus the search input after it mounts. */
                  () => document.querySelector(".searchbox input")?.focus(),
                  100,
                );
              }}
            >
              <Icon name="search" size={20} />
            </button>
            <button
              className="avatar"
              aria-label={t("Runner passport", "跑者护照")}
              onClick={/* Open the runner's passport. */ () => go("/passport")}
            >
              <Icon name="user" size={18} />
            </button>
            <button
              className="icon-btn"
              aria-label={t("Menu", "菜单")}
              onClick={/* Open the navigation menu. */ () => M(true)}
            >
              <Icon name="menu" size={20} />
            </button>
          </div>
        </div>
      </header>
      <div className="shell" key={navkey}>
        {screen}
      </div>
      <footer>
        <div className="footer-inner">
          <div className="footer-brand">
            <Logo />
            <small>{t("Global race calendar", "全球赛事日历")}</small>
            <div className="footer-settings">
              <Select
                aria="Language"
                value={lang}
                onChange={changeLanguage}
                options={[
                  ["en", "English"],
                  ["zh", "中文"],
                ]}
              />
              <Select
                aria="Display currency"
                value={currency}
                onChange={setCurrency}
                options={currencies}
              />
            </div>
          </div>
          {foot.map(/* Build one group of footer links. */ ([label, links]) => (
            <div className="footer-links" key={label}>
              <b>{label}</b>
              {links.map(/* Render a localized footer destination. */ ([u, l]) => (
                <A key={u} to={u}>
                  {l}
                </A>
              ))}
            </div>
          ))}
        </div>
      </footer>
      {menu && (
        <Dialog
          title={t("WorldEndurance", "WorldEndurance")}
          close={/* Dismiss the navigation dialog. */ () => M(false)}
        >
          <div className="menu-grid">
            {foot
              .flatMap(/* Extract links from each navigation group. */ ([label, links]) => links)
              .filter(
                /** Omit secondary company pages from the compact menu. */
                ([p]) =>
                  ![
                    "/mission",
                    "/about",
                    "/open-source",
                    "/copyright",
                    "/coverage",
                  ].includes(p),
              )
              .map(/* Render a menu destination. */ ([url, l]) => (
                <A to={url} key={url}>
                  {l}
                  <Icon name="right" size={15} />
                </A>
              ))}
            {me.admin && (
              <A to="/admin">
                {t("Admin review desk", "管理审核中心")}
                <Icon name="settings" size={16} />
              </A>
            )}
          </div>
          <hr />
          <div className="button-row">
            <Btn
              icon="globe"
              onClick={/* Switch languages while dismissing the menu. */ () => {
                M(false);
                changeLanguage(lang === "en" ? "zh" : "en");
              }}
            >
              {lang === "en" ? "中文" : "English"}
            </Btn>
            {me.signedIn && emailAuth && (
              <form method="post" action="/api/auth/signout" onSubmit={signOut}>
                <button className="btn" type="submit">{t("Sign out", "退出登录")}</button>
              </form>
            )}
            {me.signedIn && !emailAuth && (
              <a
                className="btn"
                target="_top"
                href="/signout-with-chatgpt?return_to=/"
              >
                {t("Sign out", "退出登录")}
              </a>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
/** Keep routes, catalog data and the signed-in runner’s state in sync. */
export default function RaceApp({ initialPath }) {
  const [address, U] = useState(initialPath),
    [rev, J] = useState(0),
    [all, All] = useState(seed),
    [me, Me] = useState(guest),
    [currency, Cur] = useState("USD"),
    [notice, N] = useState(""),
    [missingFeature, setMissingFeature] = useState(null),
    [loadError, F] = useState(""),
    [catalogMode, setCatalogMode] = useState("loading");
  const timer = useRef(null);
  const locationPath = address.split("?")[0];
  const lang = /^\/(zh|cn)(\/|$)/.test(locationPath) ? "zh" : "en";
  const path = norm(locationPath);
  const params = new URLSearchParams(address.split("?").slice(1).join("?"));
  /** Choose the current language's interface string. */
  const t = (a, b) => (lang === "zh" ? b : a);
  /** Build a site-relative link in the current language. */
  const href = (p) => "/" + lang + (p === "/" ? "" : p);
  /** Keep the runner's current page and form state while explaining an unavailable action. */
  function explainFeature(feature, race) {
    setMissingFeature({ feature, race });
  }
  /** Show a temporary message and replace any existing dismissal timer. */
  function notify(s) {
    N(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(/* Dismiss the current notification. */ () => N(""), 6500);
  }
  /** Save scroll position and navigate using a view transition when available. */
  function navigate(next) {
    history.replaceState({ ...history.state, scroll: scrollY }, "");
    /** Commit the new route and reset its scroll position. */
    const update = () => {
      history.pushState({ scroll: 0 }, "", next);
      flushSync(/* Update route state before the shared-element transition completes. */ () => {
        U(next);
        J(/* Advance the navigation revision to remount page state. */ (v) => v + 1);
      });
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    if (
      document.startViewTransition &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.startViewTransition(update);
    else update();
  }
  /** Navigate to a localized internal path. */
  const go = (p) => navigate(href(p));
  /** Preserve the current page and query while changing languages. */
  const changeLanguage = (l) =>
    navigate("/" + l + (path === "/" ? "" : path) + location.search);
  /** Call the first-party JSON API and surface unsuccessful responses. */
  async function api(key, data) {
    const res = await fetch("/api/" + key, {
      method: data ? "POST" : "GET",
      headers: data ? { "Content-Type": "application/json" } : {},
      body: data ? JSON.stringify(data) : undefined,
    });
    const content = await res.json().catch(/* Mark an unexpected HTML or empty response as a service failure. */ () => null);
    if (!res.ok || content == null) {
      if (content?.code === "FEATURE_NOT_READY") {
        const feature = ["runsignup", "ai", "world"].includes(content.feature) ? content.feature : "accountData";
        if (data && key !== "engagement") {
          explainFeature(feature, all.find(/* Find the organizer link for the requested edition. */ (race) => race.id === data.id));
        }
        throw Error(t("This feature isn’t ready yet.", "这项功能尚未开放。"));
      }
      throw Error(content?.error || t("The service couldn’t complete the request. Please try again.", "服务暂时无法完成请求，请重试。"));
    }
    return content;
  }
  /** Reload the signed-in user's private state. */
  const reload = async () => {
    const result = await api("me");
    Me(result);
    return result;
  };
  /** Replace the local catalog with the latest server records. */
  const refreshCatalog = async () => {
    try {
      const result = await api("catalog");
      All(result.races);
      setCatalogMode(result.mode === "snapshot" ? "snapshot" : "live");
      return result;
    } catch (error) {
      setCatalogMode("error");
      throw error;
    }
  };
  useEffect(/* Load preferences and server data, then subscribe to browser navigation. */ () => {
    /** Restore the location and saved scroll position on history changes. */
    const sync = () => {
      U(location.pathname + location.search);
      J(/* Invalidate page state after a history change. */ (v) => v + 1);
      requestAnimationFrame(/* Restore scroll after the destination has rendered. */ () =>
        window.scrollTo(0, history.state?.scroll || 0),
      );
    };
    U(location.pathname + location.search);
    const initialCur = localStorage.getItem("we-currency");
    if (currencies.includes(initialCur)) Cur(initialCur);
    Promise.all([reload(), refreshCatalog()]).catch(/* Expose a startup data-loading failure in the interface. */ (e) => F(e.message));
    window.addEventListener("popstate", sync);
    return /* Remove the history listener on unmount. */ () => window.removeEventListener("popstate", sync);
  }, []);
  useEffect(/* Update the document language and page title for the current route. */ () => {
    document.documentElement.lang = lang;
    document.title =
      path === "/"
        ? "WorldEndurance · " + t("Race calendar", "赛事日历")
        : (all.find(/* Identify the race name used in a detail-page title. */ (r) => "/events/" + r.id === path)?.title ||
            path.split("/").pop()) + " · WorldEndurance";
  }, [address, lang, all]);
  /** Check whether the current runner has saved a race. */
  const saved = (id) => me.favorites.some(/* Match the favorite's race ID. */ (f) => f.race === id);
  const flight = useRef(new Set());
  /** Serialize changes to a race's saved state or notification subscription. */
  async function toggle(r, alert = false) {
    if (flight.current.has(r.id)) return;
    if (!me.signedIn) {
      location.assign(
        signInHref(location.pathname + location.search),
      );
      return;
    }
    flight.current.add(r.id);
    const fav = me.favorites.find(/* Find the current favorite and its alert setting. */ (x) => x.race === r.id);
    try {
      await api("favorite", {
        id: r.id,
        saved: alert ? true : !fav,
        alerts: alert ? !fav?.alerts : !!fav?.alerts,
      });
      await reload();
      notify(
        alert
          ? fav?.alerts
            ? t("Alerts turned off", "已关闭提醒")
            : t("Race alerts enabled", "已开启提醒")
          : fav
            ? t("Removed from saved races", "已取消收藏")
            : t("Race saved", "赛事已收藏"),
      );
    } catch (e) {
      notify(e.message);
    } finally {
      flight.current.delete(r.id);
    }
  }
  /** Share the current link with the system share sheet or clipboard. */
  async function share(title) {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        notify(t("Link copied", "已复制链接"));
      }
    } catch (e) {
      if (e.name !== "AbortError")
        notify(
          t(
            "Copy the address from your browser to share.",
            "请复制浏览器地址以分享。",
          ),
        );
    }
  }
  const navkey = locationPath + "#" + rev + (rev === 0 ? address : "");
  return (
    <C.Provider
      value={{
        t,
        lang,
        all,
        me,
        go,
        params,
        href,
        currency,
        setCurrency: /* Apply and persist the user's display currency. */ (v) => {
          Cur(v);
          localStorage.setItem("we-currency", v);
        },
        changeLanguage,
        navkey,
        notify,
        saved,
        toggle,
        api,
        reload,
        refreshCatalog,
        catalogMode,
        explainFeature,
        share,
      }}
    >
      <Shell path={path} />
      {missingFeature && <FeatureNotice {...missingFeature} close={/* Return to the interrupted action. */ () => setMissingFeature(null)} />}
      {catalogMode === "snapshot" && !loadError && (
        <div className="service-note" role="status">{t("Published race calendar · Live updates aren’t connected yet.", "已发布的赛事日历 · 实时更新尚未接入。")}</div>
      )}
      {loadError && (
        <div className="service-note" role="status">
          {t(
            "Showing the last published catalog. Account services are unavailable.",
            "正在显示已发布目录，账户服务暂不可用。",
          )}{" "}
          <button onClick={/* Retry loading the application after a service error. */ () => location.reload()}>
            {t("Retry", "重试")}
          </button>
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          <Icon name="done" size={17} />
          {notice}
          <button aria-label="Close message" onClick={/* Dismiss the current status message. */ () => N("")}>
            <Icon name="x" size={14} />
          </button>
        </div>
      )}
    </C.Provider>
  );
}
