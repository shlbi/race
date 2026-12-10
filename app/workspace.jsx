/* Organizer submissions, moderation, catalog import and partner administration screens. */
"use client";
import React, { useState, useEffect } from "react";
import { A, Btn, Empty, Field, Icon, PageHead, Select, useApp } from "./ui";
import { RacePicker } from "./athlete";
import { prettyDate, sports, statuses, currencies } from "../lib/world/model";
const modes = [
  "verification",
  "claim",
  "submit",
  "edit",
  "report",
  "partner",
  "copyright",
  "contact",
];
/** Translate request types for organizer and partner workflows. */
function labels(t) {
  return {
    verification: t("Verify organization", "机构认证"),
    claim: t("Claim a race", "认领赛事"),
    submit: t("Submit a race", "提交赛事"),
    edit: t("Maintain a race", "维护赛事"),
    report: t("Report an issue", "提交问题"),
    partner: t("Request partner access", "申请合作访问"),
    copyright: t("Copyright request", "版权请求"),
    contact: t("Contact the team", "联系团队"),
  };
}
/** Collect submissions, ownership evidence and authorized event updates for moderation. */
export function Organizer({ mode, org = true }) {
  const { t, all, params, me, api, notify, reload, lang } = useApp();
  const [kind, K] = useState(mode || params.get("kind") || "verification"),
    [race, R] = useState(params.get("race") || ""),
    [working, W] = useState(false),
    [done, D] = useState(""),
    [error, E] = useState(""),
    [event, Ev] = useState({ country: "US", sport: "Road", status: "unknown" });
  const names = labels(t);
  const [insights, Insights] = useState([]);
  useEffect(/* Load engagement counts for authenticated organizers. */ () => {
    if (me.signedIn)
      api("insights")
        .then(Insights)
        .catch(/* Leave the submission form usable when insights are unavailable. */ () => {});
  }, [me]);
  useEffect(/* Populate an edit request from the chosen edition. */ () => {
    if (kind === "edit") {
      const r = all.find(/* Find the record whose fields will be edited. */ (x) => x.id === race);
      if (r) Ev({ ...r });
    }
  }, [race, kind, all]);
  const selectRace = ["claim", "edit", "report"].includes(kind),
    eventForm = kind === "submit" || kind === "edit";
  /** Validate evidence size and submit the request for review. */
  async function save(e) {
    e.preventDefault();
    W(true);
    D("");
    E("");
    const data = new FormData(e.target);
    try {
      let attachment;
      const file = data.get("attachment");
      if (file?.size) {
        if (file.size > 650000)
          throw Error(
            t(
              "Choose a PDF or image under 650 KB.",
              "请选择小于650 KB的文件。",
            ),
          );
        attachment = await new Promise(/* Read the selected attachment into memory for the private evidence upload. */ (res, rej) => {
          const reader = new FileReader();
          reader.onload = /* Resolve the attachment's MIME type and encoded bytes. */ () =>
            res({ type: file.type, data: String(reader.result).split(",")[1] });
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });
      }
      const body = {
        ...Object.fromEntries(data),
        attachment,
        kind,
        race: selectRace ? race : "",
        event,
        shareRights: data.has("shareRights"),
      };
      const resp = await api("request", body);
      D(
        t("Received. Your reference is ", "已收到，编号为 ") +
          resp.id.slice(0, 8),
      );
      await reload();
    } catch (e) {
      E(e.message);
    } finally {
      W(false);
    }
  }
  return (
    <>
      <PageHead
        kicker={
          org
            ? t("For organizers", "主办方专区")
            : t("WorldEndurance", "世界耐力赛事")
        }
        title={org ? t("Organizer center", "主办方中心") : names[kind]}
      >
        {org
          ? t(
              "Verify your organization, claim an event and keep runners informed.",
              "认证机构、认领赛事并维护官方信息。",
            )
          : null}
      </PageHead>
      <div className="workspace-layout">
        <aside className="panel side-nav">
          {(org ? modes.slice(0, 5) : [kind]).map(/* Render an organizer workflow tab. */ (k) => (
            <button
              className={kind === k ? "selected" : ""}
              key={k}
              onClick={/* Change workflows and clear the preceding result. */ () => {
                K(k);
                D("");
                E("");
              }}
            >
              <Icon
                name={
                  {
                    verification: "trust",
                    claim: "flag",
                    submit: "plus",
                    edit: "settings",
                    report: "report",
                    partner: "code",
                    copyright: "doc",
                    contact: "mail",
                  }[k]
                }
              />
              {names[k]}
            </button>
          ))}
          {org && (
            <A to="/organizers/plans">
              <Icon name="book" />
              {t("Organizer services", "主办方服务")}
            </A>
          )}
          {me.admin && (
            <A to="/admin">
              <Icon name="settings" />
              {t("Review desk", "审核中心")}
            </A>
          )}
        </aside>
        <section>
          {insights.length > 0 && (
            <div className="panel">
              <h2>{t("Organizer insights", "主办方数据")}</h2>
              {insights.map(/* Show views, entry clicks and saves for a claimed race. */ (x) => (
                <div key={x.id} className="requestline">
                  <A to={"/events/" + x.id}>{x.title}</A>
                  <small>
                    {x.views} views · {x.entries} official clicks · {x.saves}{" "}
                    saves
                  </small>
                </div>
              ))}
            </div>
          )}
          <form key={kind} className="panel form-stack" onSubmit={save}>
            <h2>{names[kind]}</h2>
            {kind === "verification" && (
              <p>
                {t(
                  "Use an official organization page, domain or evidence document so a reviewer can confirm your identity.",
                  "提供官网、域名或证明文件，便于审核机构身份。",
                )}
              </p>
            )}
            {kind === "claim" && (
              <p>
                {t(
                  "Claims link your verified organization to one existing race.",
                  "将已认证机构与现有赛事关联。",
                )}
              </p>
            )}
            {selectRace && (
              <Field label={t("Race", "赛事")}>
                <RacePicker rows={all} value={race} onChange={R} required />
              </Field>
            )}
            {!eventForm && (
              <>
                <div className="form-grid">
                  <Field label={t("Your name", "姓名")}>
                    <input
                      name="name"
                      defaultValue={me.profile?.name || ""}
                      maxLength={140}
                      required
                    />
                  </Field>
                  <Field label={t("Contact email", "电子邮箱")}>
                    <input type="email" name="email" required />
                  </Field>
                </div>
                {["verification", "claim", "partner"].includes(kind) && (
                  <Field label={t("Organization", "机构")}>
                    <input name="organization" required maxLength={180} />
                  </Field>
                )}
                <Field label={t("Details", "说明")}>
                  <textarea name="message" rows={4} required maxLength={3000} />
                </Field>
                <Field label={t("Supporting URL", "证明链接")}>
                  <input
                    name="evidence"
                    type="url"
                    placeholder="https://"
                    required={["verification", "claim"].includes(kind)}
                  />
                </Field>
                {["verification", "claim"].includes(kind) && (
                  <Field
                    label={t(
                      "Supporting document (optional, 650 KB)",
                      "证明文件（可选，650 KB）",
                    )}
                  >
                    <input
                      type="file"
                      name="attachment"
                      accept="application/pdf,image/png,image/jpeg"
                    />
                  </Field>
                )}
              </>
            )}
            {eventForm && (
              <>
                <div className="form-grid">
                  {[
                    ["title", t("Event name", "赛事名"), "text", true],
                    ["titleZh", t("Chinese event name", "中文名"), "text"],
                    ["date", t("Start date", "开始日期"), "date", true],
                    ["endDate", t("End date", "结束日期"), "date"],
                    ["city", t("City", "城市"), "text", true],
                    ["country", t("Country code", "国家代码"), "text", true],
                    ["region", t("State or region", "州或地区"), "text"],
                    ["venue", t("Venue", "场馆"), "text"],
                    ["host", t("Organizer", "主办方"), "text"],
                    ["distances", t("Distances", "距离"), "text"],
                    ["price", t("Entry fee", "费用"), "number"],
                    ["currency", t("Currency", "币种"), "text"],
                    ["course", t("Course", "赛道"), "text"],
                    ["difficulty", t("Difficulty", "难度"), "text"],
                    ["certification", t("Certification", "认证"), "text"],
                    ["altitude", t("Altitude (m)", "海拔（米）"), "number"],
                    ["lat", t("Latitude", "纬度"), "number"],
                    ["lon", t("Longitude", "经度"), "number"],
                  ].map(/* Render a structured event field with its input type. */ ([k, l, type, required]) => (
                    <Field key={k} label={l}>
                      <input
                        required={required}
                        step={type === "number" ? "any" : undefined}
                        type={type}
                        value={event[k] ?? ""}
                        onChange={/* Update the matching property of the event draft. */ (e) => Ev({ ...event, [k]: e.target.value })}
                      />
                    </Field>
                  ))}
                  {[
                    ["sport", t("Discipline", "项目"), sports],
                    ["status", t("Registration", "报名"), statuses],
                    [
                      "format",
                      t("Format", "形式"),
                      ["In person", "Virtual", "Hybrid"],
                    ],
                  ].map(/* Render an event field with a controlled vocabulary. */ ([k, l, opts]) => (
                    <Field key={k} label={l}>
                      <Select
                        value={event[k] || opts[0]}
                        options={opts}
                        onChange={/* Store a selected event attribute. */ (v) => Ev({ ...event, [k]: v })}
                      />
                    </Field>
                  ))}
                </div>
                <Field label={t("Official race URL", "官方赛事链接")}>
                  <input
                    required
                    type="url"
                    value={event.url || ""}
                    onChange={/* Update the organizer’s official event link. */ (e) => Ev({ ...event, url: e.target.value })}
                  />
                </Field>
                {[
                  ["description", t("Event description", "赛事说明")],
                  ["descriptionZh", t("Chinese description", "中文说明")],
                ].map(/* Render a localized event description field. */ ([k, l]) => (
                  <Field key={k} label={l}>
                    <textarea
                      value={event[k] || ""}
                      onChange={/* Store the edited event description. */ (e) => Ev({ ...event, [k]: e.target.value })}
                    />
                  </Field>
                ))}
                <label className="check-row">
                  <input type="checkbox" name="shareRights" />
                  {t(
                    "I authorize distribution of these event fields to data partners.",
                    "我授权向数据合作伙伴分发这些赛事字段。",
                  )}
                </label>
              </>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            {done && (
              <p className="success" role="status">
                {done}
              </p>
            )}
            <button
              disabled={working || (selectRace && !race)}
              className="btn primary"
            >
              {working
                ? t("Submitting…", "提交中…")
                : t("Submit for review", "提交审核")}
            </button>
          </form>
          <div className="panel top-space">
            <h2>{t("My requests", "我的申请")}</h2>
            {me.requests.filter(/* Check whether the user has any organizer or partner requests. */ (x) => x.kind !== "review").length ? (
              me.requests
                .filter(/* Exclude community comments from the organizer's request history. */ (x) => x.kind !== "review")
                .map(/* Show a request reference, date and review decision. */ (x) => (
                  <div className="requestline" key={x.id}>
                    <div>
                      <b>{names[x.kind] || x.kind}</b>
                      <small>
                        {x.id.slice(0, 8)} · {prettyDate(x.created, lang)}
                      </small>
                    </div>
                    <span className="tag">{x.state}</span>
                  </div>
                ))
            ) : (
              <p>
                {t(
                  "Your submissions and decisions will appear here.",
                  "提交与审核记录将在此显示。",
                )}
              </p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
/** Provide authorized staff with review, import and partner-key controls. */
export function Admin() {
  const { t, me, api, notify, reload, refreshCatalog, all, explainFeature } = useApp();
  const [enrichId, EnrichId] = useState("");
  const [desk, D] = useState(null),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [key, K] = useState(""),
    [page, P] = useState(1),
    [sample, S] = useState("");
  /** Fetch the latest review desk state. */
  const load = () =>
    api("admin")
      .then(D)
      .catch(/* Display a review-desk loading failure. */ (e) => E(e.message));
  useEffect(/* Load the desk when administrator authorization becomes available. */ () => {
    if (me.admin) load();
  }, [me.admin]);
  /** Run an administrative action and refresh dependent catalog and account state. */
  async function run(name, data) {
    B(true);
    E("");
    try {
      const result = await api(name, data);
      if (result.key) K(result.key);
      else if (result.received != null)
        notify(result.received + " records, " + result.changed + " changed");
      else notify(t("Saved", "已保存"));
      await Promise.all([load(), reload(), refreshCatalog()]);
      return result;
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  if (!me.admin)
    return (
      <Empty title={t("Administrator access required", "需要管理员权限")} />
    );
  return (
    <>
      <PageHead title={t("Review desk", "审核中心")}>
        {t(
          "Review submissions, manage data access and refresh the catalog.",
          "审核提交、管理数据访问并更新赛事目录。",
        )}
      </PageHead>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      {desk && (
        <>
          <section className="panel">
            <h2>{t("Review queue", "审核队列")}</h2>
            {desk.requests.filter(/* Check whether the moderation queue is empty. */ (x) => x.state === "pending").length ===
              0 && <p>{t("The queue is clear.", "暂无待审核事项。")}</p>}
            {desk.requests
              .filter(/* Select pending requests for moderation. */ (x) => x.state === "pending")
              .map(/* Display the evidence and actions for one pending request. */ (x) => (
                <div className="review-item" key={x.id}>
                  <div className="requestline">
                    <b>
                      {x.kind} ·{" "}
                      {x.payload.organization ||
                        x.payload.event?.title ||
                        x.payload.name}
                    </b>
                    <span>{x.id.slice(0, 8)}</span>
                  </div>
                  <p>
                    {x.payload.message}{" "}
                    {x.payload.rating ? "★ " + x.payload.rating : ""}
                  </p>
                  {x.race && (
                    <A to={"/events/" + x.race}>{t("View race", "查看赛事")}</A>
                  )}
                  {x.payload.evidence && (
                    <p>
                      <a
                        href={x.payload.evidence}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("Open evidence", "查看证明")}
                      </a>
                    </p>
                  )}
                  {x.payload.file && (
                    <p>
                      <a href={"/api/evidence?id=" + x.id}>
                        {t("Download attachment", "下载附件")}
                      </a>
                    </p>
                  )}
                  {x.kind === "enrichment" && (
                    <p>
                      <b>{x.payload.titleZh}</b>
                      <br />
                      {x.payload.descriptionZh}
                    </p>
                  )}
                  {x.payload.event && (
                    <details>
                      <summary>{t("Event fields", "赛事字段")}</summary>
                      <pre>{JSON.stringify(x.payload.event, null, 2)}</pre>
                    </details>
                  )}
                  <div className="button-row">
                    <Btn
                      disabled={busy}
                      onClick={/* Approve the reviewed request. */ () =>
                        run("moderate", { id: x.id, approve: true })
                      }
                    >
                      {t("Approve", "通过")}
                    </Btn>
                    <Btn
                      disabled={busy}
                      onClick={/* Decline the reviewed request. */ () =>
                        run("moderate", { id: x.id, approve: false })
                      }
                    >
                      {t("Decline", "拒绝")}
                    </Btn>
                  </div>
                </div>
              ))}
          </section>
          <div className="two-col top-space">
            <section className="panel form-stack">
              <h2>{t("Partner keys", "合作密钥")}</h2>
              <form
                className="form-stack"
                onSubmit={/* Read the requested scopes and issue a one-time partner credential. */ (e) => {
                  e.preventDefault();
                  const f = new FormData(e.target);
                  run("key", {
                    label: f.get("label"),
                    tier: f.get("tier"),
                    export: f.has("export"),
                  });
                }}
              >
                <Field label={t("Partner name", "合作方名称")}>
                  <input name="label" required />
                </Field>
                <select name="tier">
                  <option>sandbox</option>
                  <option>production</option>
                </select>
                <label className="check-row">
                  <input type="checkbox" name="export" />
                  dataset.export
                </label>
                <button disabled={busy} className="btn dark">
                  {t("Issue key", "生成密钥")}
                </button>
              </form>
              {key && (
                <div className="key-result">
                  <b>{t("Copy now. Shown once.", "立即复制，仅显示一次。")}</b>
                  <code>{key}</code>
                  <Btn
                    icon="copy"
                    onClick={/* Copy the newly issued key before clearing its display. */ () =>
                      navigator.clipboard
                        .writeText(key)
                        .then(/* Hide the key after clipboard transfer succeeds. */ () => K(""))
                        .catch(/* Offer manual copying when the clipboard is unavailable. */ () => notify("Select and copy the key above."))
                    }
                  >
                    {t("Copy & hide", "复制并隐藏")}
                  </Btn>
                </div>
              )}
              {desk.keys.map(/* Show a partner key's scope and revocation state. */ (k) => (
                <div key={k.hash} className="requestline">
                  <div>
                    <b>{k.label}</b>
                    <small>
                      {k.tier} · {k.scope}
                    </small>
                  </div>
                  {k.active ? (
                    <Btn
                      disabled={busy}
                      onClick={/* Revoke the selected partner key. */ () => run("revoke", { hash: k.hash })}
                    >
                      {t("Revoke", "撤销")}
                    </Btn>
                  ) : (
                    <small>{t("Revoked", "已撤销")}</small>
                  )}
                </div>
              ))}
            </section>
            <section className="panel form-stack">
              <h2>{t("Catalog sources", "数据来源")}</h2>
              <div className="requestline">
                <b>{t("Email delivery", "邮件发送")}</b>
                <span className="tag">
                  {desk.connections.mail ? "Connected" : "Sender needed"}
                </span>
              </div>
              <Field label={t("Bilingual enrichment draft", "双语翻译草稿")}>
                <RacePicker rows={all} value={enrichId} onChange={EnrichId} />
              </Field>
              <Btn
                disabled={busy || (desk.connections.ai && !enrichId)}
                onClick={/* Request a reviewable bilingual draft for one race. */ () => desk.connections.ai ? run("enrich", { id: enrichId }) : explainFeature("ai")}
              >
                {desk.connections.ai
                  ? t("Generate draft", "生成草稿")
                  : t("AI key needed", "需要 AI 密钥")}
              </Btn>
              <div className="requestline">
                <b>RunSignup</b>
                <span className="tag">
                  {desk.connections.runsignup
                    ? "Connected"
                    : "Credentials needed"}
                </span>
              </div>
              <div className="requestline">
                <b>WorldEndurance API</b>
                <span className="tag">
                  {desk.connections.world ? "Connected" : "Credentials needed"}
                </span>
              </div>
              <Field label={t("Partner feed page", "合作数据页码")}>
                <input
                  type="number"
                  min="1"
                  value={page}
                  onChange={/* Select the upstream partner feed page. */ (e) => P(+e.target.value)}
                />
              </Field>
              <Btn
                icon="refresh"
                disabled={busy}
                onClick={/* Import a feed page and advance the cursor when more records exist. */ async () => {
                  if (!desk.connections.world) return explainFeature("world");
                  const r = await run("sync", { page });
                  if (r?.hasMore) P(page + 1);
                }}
              >
                {t("Import feed page", "导入数据页")}
              </Btn>
              <hr />
              <h3>{t("Import authorized event data", "导入已授权赛事数据")}</h3>
              <p>
                {t(
                  "JSON array, up to 250 records per batch. Reusing an ID updates the same race.",
                  "每批最多250条 JSON 记录，重复编号将更新同一赛事。",
                )}
              </p>
              <a className="text-btn" href="/import-example.json" download>
                {t("Download import template", "下载导入模板")}
              </a>
              <input
                type="file"
                aria-label="Catalog JSON"
                accept="application/json,.json"
                onChange={/* Read the selected local JSON file into the import preview state. */ async (e) => {
                  const f = e.target.files?.[0];
                  if (f) S(await f.text());
                }}
              />
              <form
                onSubmit={/* Parse the catalog batch and send the operator's export-rights selection. */ (e) => {
                  e.preventDefault();
                  try {
                    run("import", {
                      events: JSON.parse(sample),
                      allowExports: new FormData(e.target).has("license"),
                    });
                  } catch {
                    E("Invalid JSON file.");
                  }
                }}
              >
                <label className="check-row">
                  <input type="checkbox" name="license" />
                  {t(
                    "Export rights confirmed for flagged records",
                    "已确认标记数据的导出授权",
                  )}
                </label>
                <button disabled={busy || !sample} className="btn dark">
                  {t("Import events", "导入赛事")}
                </button>
              </form>
            </section>
          </div>
          <section className="panel top-space">
            <h2>{t("Audit history", "审核记录")}</h2>
            {desk.requests
              .filter(/* Select requests that already have a review decision. */ (x) => x.state !== "pending")
              .slice(0, 25)
              .map(/* Render one moderation audit entry. */ (x) => (
                <div className="requestline" key={x.id}>
                  <b>
                    {x.kind} · {x.id.slice(0, 8)}
                  </b>
                  <span>{x.state}</span>
                </div>
              ))}
            {desk.runs.map(/* Show records received and changed in an import run. */ (r) => (
              <div className="requestline" key={r.id}>
                <b>{r.source}</b>
                <span>
                  {r.received} received · {r.changed} changed ·{" "}
                  {r.created.slice(0, 10)}
                </span>
              </div>
            ))}
            {desk.usage.map(/* Show one partner API request with its endpoint and date. */ (l, i) => (
              <div className="requestline" key={i}>
                <b>{l.label}</b>
                <span>
                  {l.path} · {l.created.slice(0, 10)}
                </span>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
