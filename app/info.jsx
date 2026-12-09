/* Public information, source coverage and partner documentation screens. */
"use client";
import React from "react";
import { A, Icon, PageHead, useApp } from "./ui";
import { rateDate } from "../lib/world/model";
const roles = [
  "Software Engineer",
  "Full-Stack Engineer",
  "AI / ML Engineer",
  "Data Engineer",
  "Data Scientist",
  "Data Acquisition / Crawler Engineer",
  "Product Manager",
  "Product / UX Designer",
  "QA / Product Testing",
  "CTO / Technical Co-Founder",
];
/** Render the requested company, organizer, data-partner or handoff page. */
export function Info({ path }) {
  const { t, all, lang, me } = useApp();
  const data = path === "/data" || path === "/data/api";
  const title = {
    "/data": t("Data partnerships", "数据合作"),
    "/data/api": t("Partner API", "合作伙伴接口"),
    "/about": t("About WorldEndurance", "关于平台"),
    "/mission": t("Our mission", "我们的使命"),
    "/organizers": t("For organizers", "主办方专区"),
    "/organizers/plans": t("Organizer services", "主办方服务"),
    "/opportunity": t("Careers", "加入我们"),
    "/open-source": t("Credits & open source", "鸣谢与开源"),
    "/coverage": t("Launch readiness", "上线准备"),
    "/copyright": t("Copyright & corrections", "版权与更正"),
  }[path];
  if (!title)
    return (
      <>
        <PageHead title={t("Page not found", "未找到页面")} />
        <A className="btn dark" to="/">
          {t("Back to calendar", "返回日历")}
        </A>
      </>
    );
  /** Link an information card to its corresponding workflow. */
  const Tile = ({ icon, title, copy, to }) => (
    <A className="feature-tile" to={to}>
      <Icon name={icon} />
      <h3>{title}</h3>
      <p>{copy}</p>
    </A>
  );
  return (
    <>
      <PageHead title={title} />
      {data ? (
        <>
          <div className="info-grid">
            <Tile
              icon="data"
              title={t("Race catalog", "赛事目录")}
              copy={
                all.length +
                " " +
                t("events with linked sources", "项赛事及来源链接")
              }
              to="/search"
            />
            <Tile
              icon="globe"
              title={t("Market coverage", "市场覆盖")}
              copy={
                new Set(all.map(/* Collect country codes for the coverage count. */ (x) => x.country)).size +
                " " +
                t("countries represented", "个国家和地区")
              }
              to="/events/map"
            />
            <Tile
              icon="code"
              title={t("Developer access", "开发者访问")}
              copy={t(
                "Read and export licensed event fields.",
                "读取与导出获授权赛事字段。",
              )}
              to="/data/api"
            />
          </div>
          <section className="panel prose">
            <h2>{t("Partner API v1", "合作伙伴 API v1")}</h2>
            <p>
              {t(
                "Use a scoped bearer key to search published, export-authorized event records. The sandbox returns fictional test records and allows 100 calls per day. Production keys allow 1,000 calls per day.",
                "使用专属密钥搜索已获授权的数据。沙箱返回虚构测试数据，每天100次请求；生产密钥每天1000次。",
              )}
            </p>
            <div className="endpoint">
              <code>GET /api/partner/v1/events</code>
              <small>
                {t(
                  "Search by keyword, country, event_type, dates, registration_status, updated_since and map bounds.",
                  "按关键字、国家、项目、日期、报名状态、变更时间和地理范围搜索。",
                )}
              </small>
            </div>
            <div className="endpoint">
              <code>GET /api/partner/v1/events/&#123;id&#125;</code>
              <small>events.read</small>
            </div>
            <div className="endpoint">
              <code>GET /api/partner/v1/events/export?format=csv</code>
              <small>dataset.export · JSON / CSV · 5,000 rows</small>
            </div>
            <p>
              {t(
                "Each response includes a request ID and quota headers. Owner-private deployments also require host access.",
                "响应包含请求编号与配额信息。私有部署还需主机访问权限。",
              )}
            </p>
            <div className="button-row">
              <A className="btn primary" to="/partner/request">
                {t("Request pilot access", "申请试用")}
              </A>
              <a href="/api/partner/v1/openapi.json" className="btn">
                {t("OpenAPI schema", "OpenAPI 文档")}
              </a>
            </div>
          </section>
        </>
      ) : path.startsWith("/organizers") ? (
        <>
          <div className="info-grid">
            <Tile
              icon="trust"
              title={t("Verify your organization", "认证机构")}
              copy={t(
                "Submit an official link and supporting evidence for review.",
                "提交官方链接与证明文件进行审核。",
              )}
              to="/organizer?kind=verification"
            />
            <Tile
              icon="flag"
              title={t("Claim an existing race", "认领已有赛事")}
              copy={t(
                "Connect an event to its verified organizer.",
                "将赛事与认证主办方关联。",
              )}
              to="/organizer?kind=claim"
            />
            <Tile
              icon="plus"
              title={t("Publish a race", "发布赛事")}
              copy={t(
                "Submit dates, venue, official entry and bilingual information.",
                "提交日期、场地、报名与双语信息。",
              )}
              to="/organizer?kind=submit"
            />
          </div>
          <section className="panel prose">
            <h2>{t("Maintain your listing", "维护赛事信息")}</h2>
            <p>
              {t(
                "Approved owners can submit changes and monitor review decisions. Organizers can discuss featured placement, campaign support and reporting with the team as a pilot.",
                "认证主办方可提交更新并查看审核结果。推广与报告服务可与团队洽谈试点。",
              )}
            </p>
            <A className="btn dark" to="/organizer">
              {t("Open organizer center", "进入主办方中心")}
            </A>
          </section>
        </>
      ) : path === "/opportunity" ? (
        <section className="panel prose">
          <p>
            {t(
              "Explore the roles listed by the startup. Each application link opens the company’s official careers page.",
              "浏览团队公布的岗位，申请链接将打开官方招聘页面。",
            )}
          </p>
          {roles.map(/* Link a listed role to the startup's official careers information. */ (n) => (
            <details key={n}>
              <summary>{n}</summary>
              <a
                href={"https://worldendurance.ai/" + lang + "/opportunity"}
                target="_blank"
                rel="noreferrer"
              >
                {t("Read the role and apply with the team", "查看岗位并申请")}
              </a>
            </details>
          ))}
        </section>
      ) : path === "/copyright" ? (
        <section className="panel prose">
          <h2>{t("Request a correction or removal", "申请更正或移除")}</h2>
          <p>
            {t(
              "Include the event URL, the material concerned, your contact details and the action requested. Rights holders can attach a supporting link for the review team.",
              "请提供赛事链接、涉及内容、联系方式和请求事项。权利人可提供证明链接。",
            )}
          </p>
          <A className="btn dark" to="/copyright/request">
            {t("Submit a rights request", "提交权利请求")}
          </A>
        </section>
      ) : path === "/open-source" ? (
        <section className="panel prose">
          <h2>{t("Software and data credits", "软件与数据鸣谢")}</h2>
          <p>
            React · MIT. Lucide icons · ISC. Natural Earth 1:110m geography ·
            public domain. GeoNames city locations · CC BY 4.0. Original
            illustrated event artwork is used throughout this edition.
          </p>
          <p>
            <a href="https://www.naturalearthdata.com/">Natural Earth</a> ·{" "}
            <a href="https://www.geonames.org/">GeoNames</a> ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          </p>
          <h2>{t("Currency display", "币种换算")}</h2>
          <p>
            {t(
              "Estimated conversions use the published USD reference snapshot from",
              "汇率估算使用美元参考快照，日期为",
            )}{" "}
            {rateDate}.{" "}
            <a href="https://www.exchangerate-api.com/">ExchangeRate-API</a>
          </p>
        </section>
      ) : path === "/coverage" ? (
        <section className="panel prose">
          <h2>{t("Catalog and migration", "目录与迁移")}</h2>
          <p>
            <a href="/launch-handoff.md" download>
              {t(
                "Download the feature inventory and credential guide",
                "下载功能清单与凭据指南",
              )}
            </a>
          </p>
          <p>
            {all.length}{" "}
            {t(
              "sourced records in this installation. The incumbent’s full race history, private accounts, organizer identities, ownership decisions, reviews and historical alerts require an authorized export and an identity migration.",
              "条来源明确的赛事。完整历史、账号、机构身份、审核记录、评论与提醒需要获授权导出和身份迁移。",
            )}
          </p>
          <h2>{t("Connect sources", "连接数据源")}</h2>
          <p>
            WorldEndurance · Request an issued bearer key with events.read and,
            for batch exports, dataset.export. Configure
            WORLDENDURANCE_PARTNER_KEY in server secrets. Verify the payload and
            redistribution rights with the startup.{" "}
            <a href="https://worldendurance.ai/en/data/api">Partner access</a>
          </p>
          <p>
            RunSignup · Sign in, choose “Register as an API caller”, describe
            the calendar use, then save RSU_API_REG and RSU_API_REG_SECRET as
            server secrets.{" "}
            <a href="https://runsignup.com/API/ApiKeys">API Keys</a>
          </p>
          <p>
            {t(
              "First-party organizer checks need no key. Registration is updated only when the source supplies an explicit entry signal. A scheduled race can still be sold out.",
              "官方核验无需密钥。仅在来源明确说明时更新报名状态；按期举行的赛事仍可能售罄。",
            )}
          </p>
          <p>
            Resend · Verify the startup’s sending domain at{" "}
            <a href="https://resend.com/domains">Resend Domains</a>, then
            configure RESEND_API_KEY and ALERT_FROM for opt-in email delivery.
          </p>
          <p>
            AI translation · Configure the startup’s OPENAI_API_KEY from{" "}
            <a href="https://platform.openai.com/api-keys">
              OpenAI project settings
            </a>
            . Drafts require editorial approval.
          </p>
          <h2>{t("Service boundaries", "服务范围")}</h2>
          <p>
            {t(
              "Runner updates are available in the passport. Email delivery and reviewed AI translation require provider credentials. Legacy email/phone sign-in, internal crawler jobs, historical moderation and production partner distribution require the startup’s services and permissions. This deployment uses its own records and review queue.",
              "跑者护照提供站内提醒。邮件、短信、原有登录、内部采集和 AI 处理、历史审核及外部 API 还需创业公司的服务与授权。",
            )}
          </p>
          {me.admin && (
            <A className="btn dark" to="/admin">
              {t("Open review desk", "打开审核中心")}
            </A>
          )}
        </section>
      ) : (
        <section className="panel prose">
          <h2>
            {path === "/mission"
              ? t(
                  "Help runners choose their next start line",
                  "帮助跑者选择下一条起跑线",
                )
              : t("One calendar for endurance events", "汇集耐力赛事的日历")}
          </h2>
          <p>
            {t(
              "WorldEndurance brings road racing, trail running, ultras, triathlon and cycling into a shared event calendar. Runners can check the source, compare dates and courses, and register with the official provider.",
              "平台汇集公路跑、越野跑、超马、铁人三项和自行车赛。跑者可核查来源、对比日期与赛道，并前往官方报名。",
            )}
          </p>
          <p>
            {t(
              "Race organizers maintain listings through a reviewed claim. Data partners can request scoped access to authorized fields.",
              "主办方通过审核认领维护赛事；合作伙伴可申请授权字段。",
            )}
          </p>
          <div className="button-row">
            <A className="btn dark" to="/search">
              {t("Explore races", "探索赛事")}
            </A>
            <A className="btn" to="/organizers">
              {t("For organizers", "主办方专区")}
            </A>
          </div>
        </section>
      )}
    </>
  );
}
