// The saved login survives bad connections and a second tab. Run: node tests/web/session.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = {};
vm.runInThisContext(`(function (window) { ${readFileSync(new URL("../../web/spark-client.js", import.meta.url), "utf8")} })`)(window);
const { createClient } = window.spark;
const jwt = (exp) => `a.${btoa(JSON.stringify({ exp }))}.b`;
const old = (t) => ({ access_token: jwt(1), refresh_token: t, user: { id: "u" } });
let api; // the fake server: each refresh token works once, like the real one
const valid = new Set(); let n = 0, calls = [];
globalThis.fetch = async (url, init) => {
  const body = init.body ? JSON.parse(init.body) : {}; calls.push([new URL(url).pathname, body]);
  if (api === "offline") throw new TypeError("Failed to fetch");
  if (api === "down") return new Response("{}", { status: 503 });
  if (!valid.delete(body.refresh_token)) return new Response('{"error":"Invalid refresh token"}', { status: 401 });
  const t = `r${++n}`; valid.add(t);
  return Response.json({ access_token: jwt(9e9), refresh_token: t, user: { id: "u" } });
};
const storage = (s) => { const m = { v: JSON.stringify(s) }; return { getItem: () => m.v ?? null, setItem: (_, v) => { m.v = v; }, removeItem: () => { m.v = null; } }; };
const open = (s) => createClient("https://api.test", null, { storage: s });
const saved = (s) => JSON.parse(s.getItem())?.refresh_token;

for (api of ["offline", "down"]) {
  valid.add("keep"); const s = storage(old("keep")), tab = open(s);
  await tab.auth.getSession(); assert.equal(saved(s), "keep", `${api} must not sign out`);
  api = "up"; await tab.auth.getSession(); assert.match(saved(s), /^r\d+$/, "renews once the server answers");
}
{ // two tabs opened on the same old session, both renew
  api = "up"; valid.add("two"); const s = storage(old("two")), a = open(s), b = open(s);
  const [x, y] = await Promise.all([a.auth.getSession(), b.auth.getSession()]);
  assert.ok(x.data.session && y.data.session, "both tabs stay signed in"); assert.ok(valid.has(saved(s)), "the saved session is the live one");
}
{ // a refused login does sign out
  const s = storage(old("revoked")), tab = open(s);
  assert.equal((await tab.auth.getSession()).data.session, null); assert.equal(s.getItem(), null);
}
{ // signing out names this session, so other devices stay in
  valid.add("mine"); const s = storage(old("mine")), tab = open(s); await tab.auth.getSession(); const mine = saved(s); calls = [];
  await tab.auth.signOut(); assert.deepEqual(calls, [["/auth/logout", { refresh_token: mine }]]);
}
console.log("session ok");
