/* Let runners sign in with a verified email code and return to the race they were browsing. */
"use client";
import { useEffect, useState } from "react";
import { loginDestination } from "../lib/auth-links";
import { A, Icon, useApp } from "./ui";
import styles from "./runner-login.module.css";

/** Render the email and verification steps with localized recovery and availability messages. */
export function RunnerLogin() {
  const { t, params, lang } = useApp();
  const [ready, setReady] = useState(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const returnTo = loginDestination(params.get("return_to") || "/" + lang + "/passport");

  useEffect(/** Check availability without prompting the runner to enter personal details first. */ () => {
    const controller = new AbortController();
    /** Only enable the form when the server has the email provider configured. */
    async function check() {
      try {
        const r = await fetch("/api/auth/status", { cache: "no-store", signal: controller.signal });
        if (!r.ok) throw new Error("unavailable");
        setReady((await r.json()).ready === true);
      } catch {
        if (!controller.signal.aborted) { setReady(false); setError("unavailable"); }
      }
    }
    check();
    return /* Stop reads on navigation. */ () => controller.abort();
  }, []);

  const messages = {
    invalid_email: t("Enter a valid email address.", "请输入有效的邮箱地址。"),
    invalid_code: t("That code is invalid or has expired. Check the latest email or request a new code.", "验证码无效或已过期。请查看最新邮件，或重新获取验证码。"),
    rate_limit: t("Please wait a minute before trying again.", "请稍等一分钟后再试。"),
    unavailable: t("Email sign-in is temporarily unavailable. Please try again later.", "邮箱登录暂时不可用，请稍后再试。"),
  };

  /** Request a new code or exchange the runner's code for a verified session. */
  async function submit(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/auth/" + action, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ...(action === "verify" ? { code } : {}) }),
      });
      const data = await r.json();
      if (!r.ok) {
        if (data.error === "not_ready") setReady(false);
        else setError(messages[data.error] ? data.error : "unavailable");
        return;
      }
      if (action === "verify") { window.location.replace(returnTo); return; }
      if (sent) setNotice(t("A new code has been sent.", "新验证码已发送。"));
      setCode("");
      setSent(true);
    } catch { setError("unavailable"); }
    finally { setBusy(false); }
  }

  /** Submit the active step with the browser's native input validation. */
  function submitForm(event) {
    event.preventDefault();
    submit(sent ? "verify" : "code");
  }

  /** Return to the email field so a mistyped address can be corrected. */
  function editEmail() { setSent(false); setCode(""); setError(""); setNotice(""); }

  const heading = ready === false ? t("Email sign-in is unavailable", "邮箱登录暂不可用")
    : sent ? t("Check your email", "请查看邮箱") : t("Sign in to your runner passport", "登录你的跑者护照");
  return (
    <section className={styles.card} aria-labelledby="login-heading">
      <div className={styles.icon}><Icon name={sent ? "mail" : "user"} size={24} /></div>
      <h1 id="login-heading">{heading}</h1>
      {ready === false ? <>
        <p>{error ? messages.unavailable : t("This feature isn’t ready yet. You can still explore races and check registration details.", "该功能尚未开放。你仍然可以浏览赛事和查看报名信息。")}</p>
        <A to="/" className="btn">{t("Explore races", "浏览赛事")}</A>
      </> : <>
        <p>{sent ? t("Enter the code we sent to ", "请输入发送至以下邮箱的验证码：") + email
          : t("Save races, track personal bests and choose the updates you want.", "收藏赛事、记录个人最佳成绩，并选择想收到的提醒。")}</p>
        <form onSubmit={submitForm} className={styles.form}>
          {sent ? <label>{t("Email code", "邮箱验证码")}
            <input key="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10}
              autoFocus required value={code} onChange={/* Keep typed digits as text to preserve leading zeros. */ (event) => setCode(event.target.value)} />
          </label> : <label>{t("Email address", "邮箱地址")}
            <input key="email" type="email" autoComplete="email" required maxLength={254}
              placeholder="you@example.com" value={email} onChange={/* Update the destination for the sign-in code. */ (event) => setEmail(event.target.value)} />
          </label>}
          {error && <p role="alert">{messages[error]}</p>}
          {notice && <p role="status">{notice}</p>}
          <button className="btn primary" disabled={busy || !ready} type="submit">{busy ? t("One moment…", "请稍候…") :
            sent ? t("Verify and sign in", "验证并登录") : t("Email me a code", "发送验证码")}</button>
        </form>
        {sent && <div className={styles.actions}>
          <button disabled={busy} type="button" onClick={/* Send a fresh code to the same address. */ () => submit("code")}>{t("Resend code", "重新发送")}</button>
          <button disabled={busy} type="button" onClick={editEmail}>{t("Change email", "更改邮箱")}</button>
        </div>}
      </>}
    </section>
  );
}
