import assert from "node:assert/strict";

const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML/static */ }
  return { status: res.status, json, text };
}

// 1. Health & Static Assets
const health = await req("GET", "/api/health");
assert.equal(health.status, 200);
assert.equal(health.json.ok, true);
assert.equal(health.json.db, "d1_ok");
console.log("PASS health:", health.json);

const home = await req("GET", "/");
assert.equal(home.status, 200);
assert.ok(home.text.includes("<html") || home.text.includes("<!DOCTYPE"));
console.log("PASS static /");

const wwPage = await req("GET", "/werewolf.html");
assert.equal(wwPage.status, 200);
console.log("PASS static /werewolf.html");

// 2. Anime routes (seeded D1)
const aStatus = await req("GET", "/api/anime/sync-status");
assert.equal(aStatus.status, 200);
assert.equal(aStatus.json.total, 500);
console.log("PASS anime sync-status:", aStatus.json);

const aLib = await req("GET", "/api/anime/library?keyword=Levi&count=5");
assert.equal(aLib.status, 200);
assert.ok(aLib.json.total >= 1);
console.log("PASS anime library search:", aLib.json.total);

const aRand = await req("GET", "/api/anime/random?count=5");
assert.equal(aRand.status, 200);
assert.equal(aRand.json.materials.length, 5);
console.log("PASS anime random:", aRand.json.materials);

const aSync = await req("POST", "/api/anime/sync");
assert.equal(aSync.status, 501);
console.log("PASS anime sync returns 501 (offline import policy)");

// 3. Draw Lots flow
const dCreate = await req("POST", "/api/rooms", {
  host_name: "Alice",
  room_name: "TestDraw",
  materials: ["苹果", "香蕉", "西瓜"],
  admin_password: "pw123"
});
assert.equal(dCreate.status, 200);
const dCode = dCreate.json.room.code;
assert.equal((await req("POST", `/api/rooms/${dCode}/join`, { name: "Bob" })).status, 200);
assert.equal((await req("POST", `/api/rooms/${dCode}/draw`, { name: "Alice" })).status, 200);
assert.equal((await req("POST", `/api/rooms/${dCode}/admin-login`, { password: "pw123" })).status, 200);
assert.equal((await req("POST", `/api/rooms/${dCode}/admin-login`, { password: "bad" })).status, 403);
assert.equal((await req("POST", `/api/rooms/${dCode}/reset`, { name: "Alice" })).status, 200);
assert.equal((await req("POST", `/api/rooms/${dCode}/leave`, { name: "Bob" })).status, 200);
assert.equal((await req("POST", `/api/rooms/${dCode}/leave`, { name: "Alice" })).status, 200);
console.log("PASS draw full lifecycle");

// 4. Auth (D1 PBKDF2)
const uniq = Date.now();
const reg = await req("POST", "/api/register", {
  username: `u_${uniq}`,
  email: `u_${uniq}@example.com`,
  password: "password123",
  confirmPassword: "password123"
});
assert.equal(reg.status, 200);
assert.equal(reg.json.ok, true);
const loginOk = await req("POST", "/api/login", { identifier: `u_${uniq}`, password: "password123" });
assert.equal(loginOk.status, 200);
const loginBad = await req("POST", "/api/login", { identifier: `u_${uniq}`, password: "wrongpassword" });
assert.equal(loginBad.status, 401);
console.log("PASS auth register/login/reject");

// 5. Werewolf v2 flow (no-angel room skips setup -> built-in words -> discussion)
const badCfg = await req("POST", "/api/werewolf/rooms", {
  host_name: "H", wolf_count: 0, civilian_count: 2, angel_count: 1, blank_count: 1
});
assert.equal(badCfg.status, 400);

const wCreate = await req("POST", "/api/werewolf/rooms", {
  host_name: "H", wolf_count: 1, civilian_count: 2, angel_count: 0, blank_count: 1
});
assert.equal(wCreate.status, 200);
const wCode = wCreate.json.room.code;
for (const p of ["P2", "P3", "P4"]) {
  assert.equal((await req("POST", `/api/werewolf/rooms/${wCode}/join`, { name: p })).status, 200);
}
const wStart = await req("POST", `/api/werewolf/rooms/${wCode}/start`, { name: "H" });
assert.equal(wStart.status, 200);
assert.equal(wStart.json.phase, "discussion");
assert.equal(wStart.json.setter, "system");

const adjBad = await req("POST", `/api/werewolf/rooms/${wCode}/adjust-discussion`, { name: "H", delta: 30 });
assert.equal(adjBad.status, 400);
const adjOk = await req("POST", `/api/werewolf/rooms/${wCode}/adjust-discussion`, { name: "H", delta: -30 });
assert.equal(adjOk.status, 200);

// Clean check of blank role visibility
let blankName = null;
for (const p of ["H", "P2", "P3", "P4"]) {
  const me = await req("GET", `/api/werewolf/rooms/${wCode}/me?name=${encodeURIComponent(p)}`);
  assert.equal(me.status, 200);
  if (me.json.me.role === "blank") blankName = p;
}
assert.ok(blankName, "blank should see own role");

const endDisc = await req("POST", `/api/werewolf/rooms/${wCode}/end-discussion`, { name: "H" });
assert.equal(endDisc.status, 200);
const advTooEarly = await req("POST", `/api/werewolf/rooms/${wCode}/advance-phase`);
assert.equal(advTooEarly.status, 409);

console.log("PASS werewolf core lifecycle");
console.log("=== ALL LOCAL WORKER SMOKE TESTS PASSED ===");
