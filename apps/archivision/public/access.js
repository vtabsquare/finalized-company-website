const $ = (id) => document.getElementById(id);
const screen = $("screen");
const svg = (d) =>
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  d +
  '"/></svg>';
const arrow = svg("M4 12h16m-6-6 6 6-6 6");
const eye = svg(
  "M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
);
const lock = svg("M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3");
const user = svg("M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0");
const loginField =
  '<label>User ID or email<span class="field">' +
  user +
  '<input required name="login" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="128" placeholder="Enter your user ID or email"></span></label>';
const pass = (title, name, fresh = false) =>
  "<label>" +
  title +
  '<span class="field">' +
  lock +
  '<input required name="' +
  name +
  '" type="password" maxlength="128" ' +
  (fresh
    ? 'minlength="15" autocomplete="new-password" placeholder="At least 15 characters"'
    : 'autocomplete="current-password" placeholder="Enter your password"') +
  '><button type="button" class="eye" aria-label="Show password">' +
  eye +
  "</button></span></label>";
const msg = '<div id="msg" role="alert"></div>';
let me,
  busy = false,
  lastActive = Date.now();
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("av-access")
    : null;
if (channel) channel.onmessage = () => location.reload();
const navigate = (hash) => {
  // Commit the destination synchronously before reloading the workspace.
  history.replaceState(null, "", hash ? "/#" + hash : "/");
  location.reload();
};
async function api(op, body = {}) {
  const response = await fetch("/api/studio/access", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-AV-Request": "studio" },
    cache: "no-store",
    credentials: "same-origin",
    body: JSON.stringify({ op, ...body }),
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 401 && op !== "login" && op !== "status") {
    navigate("");
    throw Error("Sign in again.");
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw Error("Account service unavailable. Please retry.");
  }
  if (!response.ok) {
    let err = Error(data.error || "Unable to continue.");
    err.status = response.status;
    throw err;
  }
  return data;
}
function error(e) {
  if ($("msg")) $("msg").textContent = e.message || "Please try again.";
}
function bind(callback) {
  const form = screen.querySelector("form");
  form.querySelectorAll(".eye").forEach(
    (b) =>
      (b.onclick = () => {
        const f = b.previousElementSibling;
        f.type = f.type === "password" ? "text" : "password";
        b.setAttribute(
          "aria-label",
          (f.type === "password" ? "Show" : "Hide") + " password",
        );
        b.innerHTML =
          eye +
          (f.type === "text" ? '<span aria-hidden="true">Hide</span>' : "");
      }),
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const submit = form.querySelector(".go"),
      old = submit.innerHTML;
    submit.disabled = true;
    submit.textContent = "Please wait…";
    $("msg").textContent = "";
    try {
      await callback(Object.fromEntries(new FormData(form)));
    } catch (e) {
      error(e);
    } finally {
      busy = false;
      submit.disabled = false;
      submit.innerHTML = old;
    }
  };
}
function waitForOwner(request) {
  screen.innerHTML = `<div class="kicker">Admin access</div><h1>Waiting for approval</h1>
 <p>We sent a request to the owner's Gmail. Keep this page open. Access starts only after approval.</p>
 <div class="ticket"><small>Request reference</small><strong id="reference"></strong><p id="until"></p></div>
 <p id="progress" role="status">Checking automatically…</p>
 <div class="row"><button id="cancelApproval">Cancel sign-in</button></div>`;
  $("reference").textContent = request.reference;
  $("until").textContent =
    "Expires at " + new Date(request.expires).toLocaleTimeString();
  const bar = $("progress");
  let paused = false,
    running = false,
    timer;
  const poll = async () => {
    if (!bar.isConnected || paused || running) return;
    running = true;
    try {
      const u = await api("claim");
      if (!bar.isConnected || paused) return;
      if (!u.pending) {
        channel?.postMessage("signed-in");
        navigate(u.admin && location.hash === "#admin" ? "admin" : "");
        return;
      }
      bar.textContent = "Checking automatically…";
    } catch (e) {
      if (!bar.isConnected || paused) return;
      if ([403, 410].includes(e.status)) return signin(e.message);
      bar.textContent = "Connection interrupted. Retrying…";
    } finally {
      running = false;
    }
    if (bar.isConnected && !paused) timer = setTimeout(poll, 4000);
  };
  $("cancelApproval").onclick = async () => {
    paused = true;
    clearTimeout(timer);
    try {
      await api("logout");
      signin("Sign-in cancelled.");
    } catch {
      bar.textContent = "Could not confirm cancellation. Try cancelling again.";
    }
  };
  timer = setTimeout(poll, 1800);
}
async function reviewLogin(secret) {
  if (channel) channel.onmessage = null;
  history.replaceState(null, "", "/");
  screen.innerHTML =
    '<div class="kicker">Admin access</div><h1>Review sign-in</h1><p id="reviewNote">Checking this request…</p>';
  const info = $("reviewNote");
  try {
    const details = await api("review", { secret });
    info.textContent =
      "Approve only if you recognise the request and its reference matches the sign-in screen.";
    screen.insertAdjacentHTML(
      "beforeend",
      `<div class="ticket"><small>Request reference</small><strong id="reference"></strong><p id="device"></p><p id="when"></p></div>
   <div class="row decisions"><button id="reject">Deny</button><button id="allow">Approve</button></div>${msg}
   <p class="note">If you do not recognise this request, deny it and change your SpaceWalk password. Never forward this email.</p>`,
    );
    $("reference").textContent = details.reference;
    $("device").textContent = details.device;
    $("when").textContent =
      new Date(details.requested).toLocaleString() +
      " · Expires " +
      new Date(details.expires).toLocaleTimeString();
    async function choose(decision) {
      const buttons = [$("allow"), $("reject")];
      buttons.forEach((b) => (b.disabled = true));
      try {
        const r = await api("decide", { decision, secret });
        const yes = r.decision === "approved";
        screen.innerHTML =
          '<div class="kicker">Admin access</div><h1>' +
          (yes ? "Sign-in approved" : "Sign-in denied") +
          "</h1><p>" +
          (yes
            ? "Return to the original sign-in screen. You can close this tab."
            : "This request cannot open the studio. If this was unexpected, change your SpaceWalk password.") +
          "</p>";
      } catch (e) {
        error(e);
        if (e.status !== 410) buttons.forEach((b) => (b.disabled = false));
      }
    }
    $("allow").onclick = () => choose("approved");
    $("reject").onclick = () => choose("denied");
  } catch (e) {
    info.textContent =
      e.message + " Open the latest request in Gmail to try again.";
  }
}

function signin(note = "") {
  screen.innerHTML =
    '<div class="kicker">Member access</div><h1>Welcome back</h1><p>Sign in to your VTAB SpaceWalk workspace.</p><form method="post">' +
    loginField +
    pass("Password", "password") +
    msg +
    '<button class="go">Sign in ' +
    arrow +
    '</button></form><p class="note">Need access or a password reset?<br>Contact your workspace administrator.</p>';
  $("msg").textContent = note;
  bind(async (body) => {
    me = await api("login", body);
    if (me.pending) return waitForOwner(me);
    channel?.postMessage("signed-in");
    if (me.rotate) change();
    else navigate(me.admin && location.hash === "#admin" ? "admin" : "");
  });
}
async function logout() {
  try {
    await api("logout");
    channel?.postMessage("signed-out");
    navigate("");
  } catch {
    document.body.textContent =
      "Sign-out could not be confirmed. Check your connection and retry.";
    const b = document.createElement("button");
    b.textContent = "Retry sign out";
    b.onclick = logout;
    document.body.append(b);
  }
}
function change() {
  screen.innerHTML =
    '<div class="kicker">Account security</div><h1>' +
    (me.rotate ? "Set your password" : "Change password") +
    "</h1><p>" +
    me.login +
    "<br>" +
    (me.rotate ? "Replace your temporary password to enter the studio. " : "") +
    'Use a unique passphrase of 15 or more characters.</p><form method="post">' +
    pass(me.rotate ? "Temporary password" : "Current password", "current") +
    pass("New password", "password", true) +
    pass("Confirm new password", "again", true) +
    msg +
    '<button class="go">Save password ' +
    arrow +
    '</button></form><br><div class="row"><button id="leave">Sign out</button>' +
    (me.rotate ? "" : '<button id="back">Cancel</button>') +
    "</div>";
  $("leave").onclick = logout;
  if ($("back")) $("back").onclick = () => navigate("account");
  bind(async ({ current, password, again }) => {
    if (password !== again) throw Error("New passwords do not match.");
    await api("change", { current, password });
    channel?.postMessage("changed");
    navigate(me.admin ? "admin" : "");
  });
}
function topbar() {
  $("page").classList.add("manage");
  document
    .querySelector(".hero")
    .insertAdjacentHTML(
      "beforeend",
      '<div class="row"><button id="home">Open studio ' +
        arrow +
        '</button><button id="leave">Sign out</button></div>',
    );
  $("leave").onclick = logout;
  $("home").onclick = () => navigate("");
}
function account() {
  topbar();
  screen.innerHTML =
    "<h1>My account</h1><p>" +
    me.login +
    " · " +
    (me.admin ? "Administrator" : "Client") +
    '</p><br><div class="row">' +
    (me.admin ? '<button id="users" class="go">Manage users</button>' : "") +
    '<button id="password">Change password</button></div>';
  if (me.admin) $("users").onclick = () => navigate("admin");
  $("password").onclick = () => navigate("password");
}
function editor(login) {
  screen.innerHTML =
    "<h1>" +
    (login ? "Reset password" : "Create user") +
    "</h1><p>" +
    (login
      ? "Set a temporary password for " +
        login +
        ". All current sessions will expire."
      : "Create a client with studio access only. Assign a unique user ID and a temporary password.") +
    ' The user must choose a new password at sign-in.</p><form method="post">' +
    (login ? "" : loginField) +
    pass("Temporary password", "password", true) +
    pass("Confirm password", "again", true) +
    msg +
    '<div class="row"><button class="go">' +
    (login ? "Reset password" : "Create user") +
    '</button><button type="button" id="cancel">Cancel</button></div></form>';
  $("cancel").onclick = () => users().catch(error);
  bind(async (data) => {
    if (data.password !== data.again) throw Error("Passwords do not match.");
    await api(login ? "reset" : "create", {
      login: login || data.login,
      password: data.password,
    });
    await users(login ? "Password reset." : "User created.");
  });
}
async function users(note = "") {
  screen.innerHTML =
    "<h1>User management</h1><p>Administrator · " + me.login + "</p>" + msg;
  const { users } = await api("users");
  screen.insertAdjacentHTML(
    "beforeend",
    '<br><div class="row between"><div class="row"><button id="acc">My account</button><span>' +
      users.length +
      ' accounts</span></div><button class="go" id="add">+ Create user</button></div><p role="status" id="result"></p><div class="list" id="list"></div>',
  );
  $("result").textContent = note;
  $("acc").onclick = () => navigate("account");
  $("add").onclick = () => editor();
  for (const u of users) {
    const item = document.createElement("div");
    item.className = "member";
    item.innerHTML =
      "<div><b></b><small>" +
      (u.admin ? "Administrator" : "Client") +
      '</small></div><span class="pill ' +
      (!u.enabled ? "off" : u.rotate ? "new" : "") +
      '">' +
      (!u.enabled ? "Disabled" : u.rotate ? "First login pending" : "Active") +
      "</span><div><small>Last sign-in</small>" +
      (u.last_login ? new Date(u.last_login).toLocaleDateString() : "Never") +
      '</div><div class="row"></div>';
    item.querySelector("b").textContent = u.login;
    if (!u.admin) {
      const change = u.enabled ? "Disable" : "Enable";
      item.lastElementChild.innerHTML =
        "<button>Reset password</button><button>" + change + "</button>";
      item.querySelector("button").onclick = () => editor(u.login);
      item.lastElementChild.lastElementChild.onclick = async () => {
        if (!confirm(change + " access for " + u.login + "?")) return;
        try {
          await api(change.toLowerCase(), { login: u.login });
          await users("Access updated.");
        } catch (e) {
          error(e);
        }
      };
    }
    $("list").append(item);
  }
}
const decode = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
function encode(a) {
  let out = "";
  for (let i = 0; i < a.length; i += 16384)
    out += String.fromCharCode(...a.subarray(i, i + 16384));
  return btoa(out);
}
async function openStudio() {
  const { vault, studio, id } = await api("studio");
  if (id !== me.id) return location.reload();
  const key = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(vault.match(/../g).map((x) => parseInt(x, 16))),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  const storage = "av2-" + id;
  let project,
    legacy = false,
    version = 0;
  const saved = localStorage.getItem(storage);
  if (saved) {
    const bytes = decode(saved);
    project = new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(0, 12) },
        key,
        bytes.slice(12),
      ),
    );
  } else if (me.admin && localStorage.getItem("av-v1")) {
    project = localStorage.getItem("av-v1");
    legacy = true;
  }
  window.avStorage = {
    restore: () => project,
    async save(value) {
      const n = ++version;
      try {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encrypted = await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          new TextEncoder().encode(value),
        );
        if (n !== version) return;
        const packed = new Uint8Array(12 + encrypted.byteLength);
        packed.set(iv);
        packed.set(new Uint8Array(encrypted), 12);
        localStorage.setItem(storage, encode(packed));
        if (legacy && project === value) {
          localStorage.removeItem("av-v1");
          legacy = false;
        }
      } catch {
        if ($("saved")) $("saved").textContent = "Export to save";
      }
    },
  };
  const stream = new Blob([decode(studio.code)])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const url = URL.createObjectURL(
    new Blob([await new Response(stream).arrayBuffer()], {
      type: "text/javascript",
    }),
  );
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = studio.css;
  await new Promise((ok, no) => {
    link.onload = ok;
    link.onerror = no;
    document.head.append(link);
  });
  $("accessCss").remove();
  document.body.innerHTML = studio.body;
  const profile = $("avAccount");
  profile.textContent = me.login[0].toUpperCase();
  profile.title = me.admin ? "Admin · Manage users" : "My account";
  profile.setAttribute("aria-label", profile.title);
  profile.onclick = () => navigate(me.admin ? "admin" : "account");
  try {
    await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function start() {
  if (location.hostname.endsWith(".ondigitalocean.app"))
    return location.replace("https://archivision.vtabsquare.com/");
  if (window.top !== window.self) {
    document.body.textContent = "Open VTAB SpaceWalk in its own tab.";
    return;
  }
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#review=")) location.reload();
  });
  const review = location.hash.match(/^#review=([a-f0-9]{64})$/);
  if (review) return reviewLogin(review[1]);
  try {
    me = await api("status");
    if (me.pending) return waitForOwner(me);
  } catch (e) {
    signin(e.status === 401 ? "" : e.message);
    return;
  }
  for (const name of ["pointerdown", "keydown", "wheel", "pointermove"])
    window.addEventListener(name, () => (lastActive = Date.now()), {
      passive: true,
    });
  let checking = false;
  const check = async () => {
    if (checking) return;
    if (Date.now() - lastActive > 30 * 60000) return logout();
    checking = true;
    try {
      const current = await api("status");
      if (current.id !== me.id || current.rotate !== me.rotate)
        location.reload();
    } catch {
      location.reload();
    } finally {
      checking = false;
    }
  };
  setInterval(check, 60000);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  if (me.rotate || location.hash === "#password") return change();
  if (location.hash === "#admin" && me.admin) {
    topbar();
    return users();
  }
  if (location.hash === "#account" || location.hash === "#admin")
    return account();
  await openStudio();
}
start().catch(() => {
  document.body.innerHTML =
    '<div style="padding:10%"><h1>Workspace unavailable</h1><p>Please reload. Your saved plan remains on this device.</p><br><button id="retry">Reload</button><button id="leave">Sign out</button></div>';
  $("retry").onclick = () => location.reload();
  $("leave").onclick = logout;
});
