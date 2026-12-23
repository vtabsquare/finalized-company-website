import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import auth from "../api/packages/studio/access/index.js";
import pw from "../api/packages/studio/access/password.js";
import { gunzipSync } from "node:zlib";

test("Access controls and credential lifecycle with PostgreSQL", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "CREATE ROLE av_app;" + fs.readFileSync("api/schema.sql", "utf8"),
  );
  const start = pw.token(),
    permanent = pw.token(),
    temp = pw.token(),
    mine = pw.token();
  await db.query(
    "INSERT INTO av_accounts(login,password_hash,admin,vault) VALUES ($1,$2,true,$3)",
    ["owner", await pw.hash(start), pw.token()],
  );
  await db.exec("SET ROLE av_app");
  const sql = async (parts, ...values) =>
    (
      await db.query(
        parts.reduce((q, s, i) => q + (i ? "$" + i : "") + s, ""),
        values,
      )
    ).rows;
  let mail,
    failDelivery = false;
  const call = async (op, cookie = "", data = {}, headers = {}) =>
    auth.handle(
      {
        method: "POST",
        body: JSON.stringify({ op, ...data }),
        headers: {
          origin: "https://archivision.vtabsquare.com",
          "content-type": "application/json",
          "x-av-request": "studio",
          cookie,
          ...headers,
        },
      },
      sql,
      async (msg) => {
        if (failDelivery) throw Error("offline");
        mail = msg;
      },
    );
  const sid = (r) => {
    assert.equal(r.statusCode, 200);
    assert.match(r.headers["Set-Cookie"], /Secure; HttpOnly; SameSite=Strict/);
    return r.headers["Set-Cookie"].split(";")[0];
  };
  assert.equal((await call("studio")).statusCode, 401);
  assert.equal((await call("users")).statusCode, 401);
  assert.equal(
    (await call("login", "", {}, { origin: "https://example.org" })).statusCode,
    403,
  );
  const ownerLogin = () =>
    call("login", "", { login: "OWNER", password: start });
  const cookieFor = (r) => r.headers["Set-Cookie"].split(";")[0];
  const request = async () => {
    const r = await ownerLogin();
    assert.equal(r.statusCode, 202);
    assert.equal(r.body.pending, true);
    assert.match(
      r.headers["Set-Cookie"],
      /^__Host-av=pending-[0-9a-f]{64}; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=300$/,
    );
    const secret = mail.text.match(/#review=([a-f0-9]{64})/)[1];
    assert.ok(!JSON.stringify(r).includes(secret));
    assert.ok(mail.html.includes(r.body.reference));
    return { key: cookieFor(r), secret };
  };
  assert.equal(
    (await call("login", "", { login: "owner", password: "incorrect" }))
      .statusCode,
    401,
  );
  assert.equal(mail, undefined);
  const a = await request();
  const b = await request();
  assert.equal(
    (await db.query("SELECT count(*)::int n FROM av_sessions")).rows[0].n,
    0,
  );
  assert.equal((await call("status", a.key)).body.pending, true);
  for (const op of [
    "users",
    "studio",
    "change",
    "create",
    "reset",
    "enable",
    "disable",
  ])
    assert.equal((await call(op, a.key)).statusCode, 403);
  const decide = (r, decision = "approved") =>
    call("decide", "", { secret: r.secret, decision });
  assert.equal((await decide({ secret: pw.token() })).statusCode, 410);
  assert.equal(
    (await decide({ secret: a.key.split("-").at(-1) })).statusCode,
    410,
  );
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await call("review", "", { secret: a.secret })).statusCode,
      200,
    );
  assert.equal((await call("claim", a.key)).body.pending, true);
  const approved = await decide(a);
  assert.equal(approved.statusCode, 200);
  assert.ok(!approved.headers["Set-Cookie"]);
  assert.equal((await decide(a)).statusCode, 410);
  assert.equal((await call("claim", b.key)).body.pending, true);
  assert.equal((await decide(b, "denied")).statusCode, 200);
  assert.equal((await decide(b)).statusCode, 410);
  assert.equal((await call("claim", b.key)).statusCode, 403);
  const claims = await Promise.all([
    call("claim", a.key),
    call("claim", a.key),
  ]);
  assert.deepEqual(claims.map((r) => r.statusCode).sort(), [200, 410]);
  const owner = sid(claims.find((r) => r.statusCode === 200));
  const timeout = await request();
  await db.exec(
    "RESET ROLE; UPDATE av_approvals SET expires=now() - interval '1 second'; SET ROLE av_app",
  );
  assert.equal((await decide(timeout)).statusCode, 410);
  assert.equal((await call("claim", timeout.key)).statusCode, 410);
  const cancelled = await request();
  await call("logout", cancelled.key);
  assert.equal((await decide(cancelled)).statusCode, 410);
  failDelivery = true;
  const failed = await ownerLogin();
  assert.equal(failed.statusCode, 503);
  assert.ok(!failed.headers["Set-Cookie"]);
  failDelivery = false;
  const oldRequest = await request();
  assert.equal((await decide(oldRequest)).statusCode, 200);
  assert.equal((await ownerLogin()).statusCode, 429);
  assert.equal((await call("studio", owner)).statusCode, 403);
  assert.equal((await call("users", owner)).statusCode, 403);
  const admin = sid(
    await call("change", owner, { current: start, password: permanent }),
  );
  assert.equal((await call("status", owner)).statusCode, 401);
  assert.equal((await call("claim", oldRequest.key)).statusCode, 410);
  assert.equal(
    (await call("login", "", { login: "owner", password: start })).statusCode,
    401,
  );
  const account = { login: "Designer", password: temp, admin: true };
  assert.equal(
    (await call("create", admin, { ...account, password: "short" })).statusCode,
    400,
  );
  assert.equal((await call("create", admin, account)).statusCode, 200);
  assert.equal((await call("create", admin, account)).statusCode, 409);
  const list = (await call("users", admin)).body.users;
  assert.equal(list.length, 2);
  assert.equal(list[1].admin, false);
  assert.ok(!JSON.stringify(list).includes("password_hash"));
  const member = sid(await call("login", "", account));
  const changed = sid(
    await call("change", member, { current: temp, password: mine }),
  );
  for (const op of ["users", "create", "reset", "disable", "enable"])
    assert.equal((await call(op, changed, account)).statusCode, 403);
  const result = await call("studio", changed);
  assert.equal(result.statusCode, 200);
  assert.ok(result.body.studio.code);
  assert.notEqual(result.body.vault, (await call("studio", admin)).body.vault);
  assert.equal((await call("disable", admin, account)).statusCode, 200);
  assert.equal((await call("status", changed)).statusCode, 401);
  assert.equal(
    (await call("login", "", { login: "designer", password: mine })).statusCode,
    401,
  );
  assert.equal((await call("enable", admin, account)).statusCode, 200);
  assert.equal((await call("status", changed)).statusCode, 401);
  const again = sid(
    await call("login", "", { login: "designer", password: mine }),
  );
  assert.equal((await call("reset", admin, account)).statusCode, 200);
  assert.equal((await call("studio", again)).statusCode, 401);
  assert.equal((await call("logout", admin)).statusCode, 200);
  assert.equal((await call("users", admin)).statusCode, 401);
  for (let i = 0; i < 8; i++)
    assert.equal(
      (await call("login", "", { login: "absent", password: mine })).statusCode,
      401,
    );
  assert.equal(
    (await call("login", "", { login: "absent", password: mine })).statusCode,
    429,
  );
});
test("Public build excludes workspace, private module can load dependencies", () => {
  if (!fs.existsSync("dist/index.html")) return;
  assert.ok(!fs.readFileSync("dist/index.html", "utf8").includes('id="world"'));
  const studio = JSON.parse(
    fs.readFileSync("api/packages/studio/access/studio.json"),
  );
  const js = gunzipSync(Buffer.from(studio.code, "base64")).toString();
  assert.ok(js.includes("avStorage"));
  assert.ok(fs.existsSync("dist" + studio.css));
  for (const m of js.matchAll(/"(\/assets\/[^"]+\.js)"/g))
    assert.ok(fs.existsSync("dist" + m[1]));
  for (const path of fs.readdirSync("dist/assets"))
    if (path.endsWith(".js"))
      assert.ok(
        !fs.readFileSync("dist/assets/" + path, "utf8").includes("avStorage"),
      );
});
