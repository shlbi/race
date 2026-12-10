/* Bilingual recovery screens for missing pages, race editions, and optional platform features. */
"use client";
import { A, Btn, Dialog, Icon, useApp } from "./ui";
import { safeLink } from "../lib/world/model";

const features = {
  accountData: {
    icon: "user",
    title: ["This feature isn’t ready yet.", "这项功能尚未开放。"],
    detail: ["This action needs the live race database. You can continue browsing the published calendar.", "这项操作需要连接实时赛事数据库。你仍可浏览已发布的赛事日历。"],
  },
  runsignup: {
    icon: "refresh",
    title: ["Live registration checks", "实时报名核验"],
    detail: ["Live checks aren’t connected for this provider yet. The organizer’s page has the latest entry details.", "此报名平台的实时核验尚未接入。请前往主办方官网查看最新报名信息。"],
  },
  registration: {
    icon: "flag",
    title: ["Official registration", "官方报名"],
    detail: ["The organizer hasn’t supplied an entry link for this edition yet.", "主办方尚未提供本届赛事的报名链接。"],
  },
  mail: {
    icon: "mail",
    title: ["Email alerts", "邮件提醒"],
    detail: ["Email delivery isn’t ready yet. You can still see changes to followed races in your passport.", "邮件发送功能尚未开放。你仍可在跑者护照中查看关注赛事的更新。"],
  },
  world: {
    icon: "data",
    title: ["Partner feed import", "合作数据导入"],
    detail: ["The partner feed isn’t connected yet. You can still import an authorized JSON file in the review desk.", "合作数据源尚未连接。你仍可在审核中心导入获授权的 JSON 文件。"],
  },
  ai: {
    icon: "book",
    title: ["Translation drafts", "翻译草稿"],
    detail: ["Assisted translation isn’t connected yet. You can still submit your own bilingual event details.", "辅助翻译尚未接入。你仍可手动提交双语赛事资料。"],
  },

};

/** Explain a requested feature in context and keep a working recovery action within reach. */
export function FeatureNotice({ feature, race, close }) {
  const { t } = useApp();
  const item = Object.hasOwn(features, feature) ? features[feature] : features.accountData;
  const source = safeLink(race?.sourceUrl) || safeLink(race?.url);
  return (
    <Dialog title={t(...item.title)} close={close}>
      <div className="feature-notice">
        <span className="availability-icon"><Icon name={item.icon} size={25} /></span>
        <p>{t(...item.detail)}</p>
        {source && <a className="btn primary" href={source} target="_blank" rel="noreferrer">{t("Open official source", "打开官方来源")} <Icon name="external" size={15} /></a>}
        <Btn onClick={close}>{t("Got it", "知道了")}</Btn>
      </div>
    </Dialog>
  );
}

const pages = {
  page: {
    icon: "discover",
    title: ["Page not found", "未找到页面"],
    detail: ["This link doesn’t point to a page in the race calendar.", "此链接没有对应的赛事日历页面。"],
  },
  race: {
    icon: "flag",
    title: ["Race not found", "未找到赛事"],
    detail: ["Search the calendar by race name or city to find the current listing.", "请在日历中按赛事名称或城市查找当前赛事。"],
  },
  offline: {
    icon: "refresh",
    title: ["Race lookup is unavailable", "暂时无法查询赛事"],
    detail: ["The live catalog couldn’t be reached. Try again or browse the published calendar.", "暂时无法连接实时目录。请重试，或浏览已发布的赛事日历。"],
  },
  organizer: {
    icon: "org",
    title: ["This feature isn’t ready yet.", "这项功能尚未开放。"],
    detail: ["You can verify an organization, claim a race or submit an update in the organizer center.", "你可以在主办方中心认证机构、认领赛事或提交更新。"],
  },
};

/** Offer a relevant destination for an unavailable organizer feature or an unknown page or edition. */
export function UnavailablePage({ kind = "page" }) {
  const { t } = useApp();
  const item = pages[kind];
  const organizer = kind === "organizer";
  return (
    <main className="availability-page">
      <span className="availability-icon"><Icon name={item.icon} size={30} /></span>
      <h1>{t(...item.title)}</h1>
      <p>{t(...item.detail)}</p>
      <A className="btn primary" to={organizer ? "/organizer" : "/search"}>
        {organizer ? t("Open organizer center", "进入主办方中心") : t("Find a race", "查找赛事")}
        <Icon name="right" size={16} />
      </A>
    </main>
  );
}
