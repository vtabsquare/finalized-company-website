const { token, digest } = require("./password");
const { randomInt } = require("node:crypto");
const site = "https://archivision.vtabsquare.com";
const from = "VTAB SpaceWalk <security@vtabsquare.com>";
const safe = (s) => typeof s === "string" && /^[a-f0-9]{64}$/.test(s);
const gone = {
  status: 410,
  body: { error: "This request has expired or has already been handled." },
};
const noMail = {
  status: 503,
  body: {
    error:
      "Could not send an approval request. No access was granted. Please try again later.",
  },
};
const result = (body) => ({ status: 200, body });
function deviceName(ua = "") {
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/i.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/i.test(ua)
        ? "Chrome"
        : /Safari/i.test(ua)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/i.test(ua)
    ? "iOS"
    : /Android/i.test(ua)
      ? "Android"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Macintosh/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "unknown device";
  return browser + " on " + os;
}
function notification({ secret, reference, device, requested }) {
  const url = site + "/#review=" + secret;
  const when =
    new Date(requested).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }) + " IST";
  const info =
    "Someone entered the correct administrator password. Only approve if you recognise the sign-in and the reference matches the waiting browser.";
  const warning =
    "This request expires in 5 minutes. If you did not expect it, deny it and change your SpaceWalk password. Do not forward this email.";
  return {
    from,
    subject: "VTAB SpaceWalk · Admin sign-in request " + reference,
    text: [
      info,
      "Reference " + reference,
      device,
      when,
      "Review sign-in",
      url,
      warning,
    ].join("\n\n"),
    html: `<div style="font:16px/1.55 Arial,sans-serif;color:#143e38;max-width:500px;margin:18px auto;padding:24px;border:1px solid #d9e3dd;border-radius:18px"><strong>VTAB SpaceWalk</strong><h2>Review admin sign-in</h2><p>${info}</p><div style="background:#f4f7f4;padding:18px;border-radius:12px">Request reference<br><strong style="letter-spacing:.15em;font-size:25px">${reference}</strong><br>${device} · ${when}</div><p style="margin:26px 0"><a style="display:inline-block;padding:13px 24px;border-radius:9px;color:white;background:#123e38;text-decoration:none" href="${url}">Review sign-in</a></p><p style="font-size:14px;color:#566c63">${warning}</p></div>`,
  };
}
async function send(message) {
  const key = process.env.RESEND_API_KEY,
    to = process.env.ADMIN_APPROVER;
  if (!key || !/^[-.a-zA-Z0-9_+]+@gmail\.com$/i.test(to || ""))
    throw Error("Missing delivery settings");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "User-Agent": "VTAB-SpaceWalk/1.0",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...message, to: [to] }),
    signal: AbortSignal.timeout(6500),
    redirect: "error",
  });
  if (!r.ok || !(await r.json()).id) throw Error("Delivery failed");
}
const pending = (r) => ({
  pending: true,
  reference: r.reference,
  expires: r.expires,
  device: r.device,
});
async function begin(sql, u, agent, deliver = send) {
  const browser = token(),
    secret = token(),
    reference = String(randomInt(100000, 1000000));
  const device = deviceName(agent),
    key = digest(browser);
  await sql`DELETE FROM av_approvals WHERE expires<now()`;
  const [r] =
    await sql`INSERT INTO av_approvals(browser_hash,mail_hash,account,version,reference,device)
   VALUES(${key},${digest(secret)},${u.id},${u.version},${reference},${device})
   RETURNING reference,requested,expires,device`;
  try {
    await deliver(notification({ ...r, secret }));
  } catch {
    await cancel(sql, key);
    return noMail;
  }
  return { status: 202, body: pending(r), sid: "pending-" + browser };
}
async function cancel(sql, key) {
  await sql`UPDATE av_approvals SET state='cancelled' WHERE browser_hash=${key} AND state IN ('waiting','approved')`;
}
async function review(sql, data) {
  if (!safe(data.secret)) return gone;
  const key = digest(data.secret);
  if (data.op === "review") {
    const [r] =
      await sql`SELECT r.reference,r.device,r.requested,r.expires FROM av_approvals r
     JOIN av_accounts a ON a.id=r.account AND a.enabled AND a.admin AND a.version=r.version
     WHERE r.mail_hash=${key} AND r.expires>now() AND r.state='waiting'`;
    return r ? result(r) : gone;
  }
  if (!["approved", "denied"].includes(data.decision)) return gone;
  const [row] = await sql`WITH changed AS (
   UPDATE av_approvals r SET state=${data.decision} FROM av_accounts a
   WHERE r.mail_hash=${key} AND r.expires>now() AND r.state='waiting'
   AND a.id=r.account AND a.admin AND a.enabled AND a.version=r.version
   RETURNING r.account,r.state
 ) INSERT INTO av_audit(actor,verb,target) SELECT account,'login-'||state,account FROM changed RETURNING 1 AS recorded`;
  return row ? result({ decision: data.decision }) : gone;
}
async function check(sql, key, claim) {
  if (claim) {
    // One atomic redemption. The email token alone can never establish a session.
    const sid = token();
    const [u] = await sql`WITH used AS (
      UPDATE av_approvals r SET state='used' FROM av_accounts a
      WHERE r.browser_hash=${key} AND r.state='approved' AND r.expires>now()
      AND a.id=r.account AND a.version=r.version AND a.enabled AND a.admin
      RETURNING r.account,r.version,a.rotate
   ), issued AS (
      INSERT INTO av_sessions(digest,account,version,expires)
      SELECT ${digest(sid)},account,version,now()+CASE WHEN rotate THEN interval '10 minutes' ELSE interval '8 hours' END
      FROM used RETURNING account
   ) UPDATE av_accounts a SET last_login=now() FROM issued WHERE a.id=issued.account
   RETURNING a.id,a.login,a.admin,a.rotate`;
    if (u) return { status: 200, body: u, sid };
  }
  const [r] =
    await sql`SELECT r.state,r.expires,r.reference,r.device FROM av_approvals r
  JOIN av_accounts a ON a.id=r.account AND a.enabled AND a.admin AND a.version=r.version
  WHERE r.browser_hash=${key} AND r.expires>now()`;
  if (r && ["waiting", "approved"].includes(r.state)) return result(pending(r));
  if (r?.state === "denied")
    return {
      status: 403,
      body: { error: "The account owner denied this sign-in." },
    };
  return gone;
}
module.exports = { begin, review, cancel, check, send };
