const approval = require("./approval");
const { neon } = require("@neondatabase/serverless");
const { verify, hash, token, digest } = require("./password");
const origin = "https://archivision.vtabsquare.com";
const cookie = "__Host-av";
const dummy = token() + ":" + token() + token();
function reply(statusCode, body, sid) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  };
  if (sid !== undefined)
    headers["Set-Cookie"] =
      cookie +
      "=" +
      sid +
      "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
      (sid?.startsWith("pending-") ? 300 : sid ? 28800 : 0);
  return { statusCode, headers, body };
}
const fail = (status, error) => reply(status, { error });
const denied = () => fail(403, "Access denied.");
const expired = () => reply(401, { error: "Sign in again to continue." }, "");
const busy = () => fail(429, "Too many attempts. Try again in 15 minutes.");
const clean = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const passwordOk = (v) =>
  typeof v === "string" &&
  v.length <= 128 &&
  v.trim().length >= 15 &&
  new Set(v).size >= 6;
const rule = "Choose 15–128 characters with at least 6 distinct characters.";
const summary = (u) => ({
  login: u.login,
  id: u.id,
  admin: u.admin,
  rotate: u.rotate,
});
async function limited(sql, key, max) {
  const [r] =
    await sql`INSERT INTO av_limits(bucket,attempts,until_time) VALUES (${digest(key)},1,now()+interval '15 minutes')
 ON CONFLICT(bucket) DO UPDATE SET
 attempts=CASE WHEN av_limits.until_time<=now() THEN 1 ELSE av_limits.attempts+1 END,
 until_time=CASE WHEN av_limits.until_time<=now() THEN now()+interval '15 minutes' ELSE av_limits.until_time END RETURNING attempts`;
  return r.attempts > max;
}
async function session(sql, u) {
  const sid = token();
  const [saved] =
    await sql`INSERT INTO av_sessions(digest,account,version,expires)
 SELECT ${digest(sid)},id,version,now()+CASE WHEN rotate THEN interval '10 minutes' ELSE interval '8 hours' END
 FROM av_accounts WHERE id=${u.id} AND enabled AND version=${u.version} RETURNING account`;
  if (!saved) return expired();
  return reply(200, summary(u), sid);
}
const approvalReply = ({ status, body, sid }) => reply(status, body, sid);
async function handle(http, sql, deliver) {
  const h = http?.headers || {};
  if (
    http?.method?.toUpperCase() !== "POST" ||
    h.origin !== origin ||
    h["x-av-request"] !== "studio" ||
    !/^application\/json(;|$)/i.test(h["content-type"] || "")
  )
    return denied();
  let data;
  try {
    if (!http.body || http.body.length > 4096) throw Error();
    data = JSON.parse(
      http.isBase64Encoded
        ? Buffer.from(http.body, "base64").toString()
        : http.body,
    );
    if (!data || typeof data.op !== "string") throw Error();
  } catch {
    return fail(400, "Invalid request.");
  }
  const { op, password } = data;
  if (op === "review" || op === "decide")
    return approvalReply(await approval.review(sql, data));
  const pending = (h.cookie || "").match(
    /(?:^|;\s*)__Host-av=pending-([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  const login = clean(data.login);
  const sid = (h.cookie || "").match(
    /(?:^|;\s*)__Host-av=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  const key = digest(sid || "");
  const ip = (h["cf-connecting-ip"] || h["x-forwarded-for"] || "unknown")
    .split(",")[0]
    .trim();
  if (op === "logout") {
    if (pending) await approval.cancel(sql, digest(pending));
    if (sid) await sql`DELETE FROM av_sessions WHERE digest=${key}`;
    return reply(200, { ok: true }, "");
  }
  if (op === "login") {
    if (
      !login ||
      login.length > 128 ||
      !password ||
      typeof password !== "string" ||
      password.length > 128
    )
      return fail(400, "Enter your user ID and password.");
    if (
      (await limited(sql, "ip:" + ip, 45)) ||
      (await limited(sql, "id:" + login, 8))
    )
      return busy();
    const [u] = await sql`SELECT * FROM av_accounts WHERE login=${login}`;
    if (!(await verify(password, u?.password_hash || dummy)) || !u?.enabled)
      return fail(401, "Incorrect user ID or password.");
    await sql`DELETE FROM av_limits WHERE bucket=${digest("id:" + login)} OR until_time<=now()`;
    await sql`DELETE FROM av_sessions WHERE digest=${key} OR expires<=now() OR touched<now()-interval '30 minutes'`;
    if (pending) await approval.cancel(sql, digest(pending));
    if (u.admin) {
      if (await limited(sql, "approval:" + u.id, 6)) return busy();
      return approvalReply(
        await approval.begin(sql, u, h["user-agent"], deliver),
      );
    }
    await sql`UPDATE av_accounts SET last_login=now() WHERE id=${u.id}`;
    return session(sql, u);
  }
  if (pending) {
    if (op !== "status" && op !== "claim") return denied();
    return approvalReply(
      await approval.check(sql, digest(pending), op === "claim"),
    );
  }
  if (!sid) return expired();
  const [u] =
    await sql`UPDATE av_sessions s SET touched=now() FROM av_accounts a WHERE s.account=a.id AND s.digest=${key}
 AND a.enabled AND s.version=a.version AND s.expires>now() AND s.touched>now()-interval '30 minutes' RETURNING a.*`;
  if (!u) return expired();
  if (op === "status" || op === "claim") return reply(200, summary(u));
  if (op === "change") {
    if (
      !passwordOk(password) ||
      password === data.current ||
      password.toLowerCase() === u.login
    )
      return fail(400, rule + " Use a new password.");
    if (await limited(sql, "change:" + u.id, 8)) return busy();
    if (
      typeof data.current !== "string" ||
      !(await verify(data.current, u.password_hash))
    )
      return fail(400, "Current password is incorrect.");
    const ph = await hash(password);
    const [updated] =
      await sql`UPDATE av_accounts SET password_hash=${ph},rotate=false,version=version+1 WHERE id=${u.id} AND enabled AND version=${u.version} RETURNING *`;
    if (!updated) return expired();
    await sql`DELETE FROM av_sessions WHERE account=${u.id} AND version<${updated.version}`;
    await sql`INSERT INTO av_audit(actor,verb,target) VALUES(${u.id},'change',${u.id})`;
    return session(sql, updated);
  }
  if (u.rotate) return denied();
  if (op === "studio")
    return reply(200, {
      ...summary(u),
      vault: u.vault,
      studio: require("./studio.json"),
    });
  if (!u.admin) return denied();
  if (op === "users") {
    const users =
      await sql`SELECT id,login,admin,rotate,enabled,last_login FROM av_accounts ORDER BY admin DESC,login`;
    return reply(200, { users });
  }
  if (!["create", "reset", "disable", "enable"].includes(op)) return denied();
  if (!/^[a-z0-9][a-z0-9._@+-]{2,127}$/.test(login) || login === u.login)
    return fail(
      400,
      "Enter a different user ID using 3–128 letters, digits or . _ @ + -",
    );
  if (await limited(sql, "admin:" + u.id, 80)) return busy();
  let row;
  if (op === "create" || op === "reset") {
    if (!passwordOk(password) || password.toLowerCase() === login)
      return fail(400, rule);
    const ph = await hash(password);
    if (op === "create") {
      [row] =
        await sql`INSERT INTO av_accounts(login,password_hash,vault) VALUES(${login},${ph},${token()}) ON CONFLICT(login) DO NOTHING RETURNING id`;
      if (!row) return fail(409, "That user ID is already in use.");
    } else {
      [row] =
        await sql`UPDATE av_accounts SET password_hash=${ph},rotate=true,version=version+1 WHERE login=${login} AND NOT admin RETURNING id`;
    }
  } else {
    [row] =
      await sql`UPDATE av_accounts SET enabled=${op === "enable"},version=version+1 WHERE login=${login} AND NOT admin RETURNING id`;
  }
  if (!row) return fail(404, "Account unavailable.");
  await sql`INSERT INTO av_audit(actor,verb,target) VALUES(${u.id},${op},${row.id})`;
  return reply(200, { ok: true });
}
async function main(event) {
  try {
    return await handle(event.http, neon(process.env.DATABASE_URL));
  } catch (e) {
    console.error(
      "Access service error",
      /^[A-Z0-9]{5}$/.test(e.code) ? e.code : e.name,
    );
    return fail(503, "Account service unavailable. Please retry.");
  }
}
module.exports = { main, handle };
