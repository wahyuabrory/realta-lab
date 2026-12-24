// Passcode gate, one saved copy of each practice hotel, and static files. Nothing is served before login except the login page.
interface Env { ASSETS: Fetcher; DB: D1Database; PASSCODE: string; SESSION_KEY: string }
const DAY = 86400, LIFE = 60 * DAY, MAX = 1_900_000;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sign = async (key: string, msg: string) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), enc.encode(msg)));
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
const APP_CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

async function authed(req: Request, env: Env) {
  const m = /(?:^|; )lab=(\d+)\.([0-9a-f]{64})(?:$|;)/.exec(req.headers.get("cookie") ?? "");
  return !!m && Number(m[1]) > Date.now() / 1000 && same(await sign(env.SESSION_KEY, `${m[1]}|${env.PASSCODE}`), m[2]!);
}
const page = (msg = "", status = 200) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Realta Lab</title><style>
:root{color-scheme:light dark}body{margin:0;min-height:100dvh;display:grid;place-items:center;font:400 16px/1.5 system-ui,sans-serif;background:light-dark(#fcfcfc,#0c0c0d);color:light-dark(#18181b,#f4f4f5)}
form{width:min(320px,calc(100vw - 48px));display:grid;gap:12px}svg{margin-bottom:4px}h1{font-size:28px;line-height:36px;font-weight:600;letter-spacing:-.02em;margin:0}p{margin:0;color:light-dark(#62626b,#a1a1aa);font-size:14px}label{font-size:14px;font-weight:500;margin-top:8px}
input,button{font:inherit;height:44px;border-radius:8px;box-sizing:border-box;width:100%}input{padding:0 12px;border:1px solid light-dark(#dcdcdf,#38383c);background:light-dark(#fff,#171718);color:inherit}:focus-visible{outline:2px solid light-dark(#18181b,#ffd43b);outline-offset:2px}
button{cursor:pointer;color:#18181b;font-weight:500;border:1px solid oklch(.79 .155 92);background:linear-gradient(oklch(.9 .15 95),oklch(.87 .17 92));box-shadow:inset 0 1px 0 oklch(.96 .08 98),0 1px 2px rgb(0 0 0/.16)}button:active{transform:translateY(1px)}.e{color:light-dark(#b91c1c,#fca5a5)}</style>
<form method="post" action="/login"><svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="1.5" width="14" height="21" rx="4" fill="#fcc419"/><circle cx="12" cy="6.5" r="2" fill="#18181b"/><path d="M9.5 18.5v-6h3a1.9 1.9 0 0 1 0 3.8h-3m3 0l2.2 2.2" fill="none" stroke="#18181b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><h1>Realta Lab</h1><p>Practice hotel system. All data is fictional.</p><label for="p">Passcode</label><input id="p" name="p" type="password" autocomplete="current-password" autofocus required>${msg ? `<p class="e" role="alert">${msg}</p>` : ""}<button>Open</button></form></html>`,
  { status, headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none';style-src 'unsafe-inline';form-action 'self';frame-ancestors 'none'" } });

async function login(req: Request, env: Env) {
  const ip = await sign(env.SESSION_KEY, req.headers.get("cf-connecting-ip") ?? "local"), t = Math.floor(Date.now() / 1000);
  await env.DB.prepare("DELETE FROM tries WHERE until <= ?").bind(t).run();
  const row = await env.DB.prepare("SELECT n, until FROM tries WHERE ip = ?").bind(ip).first<{ n: number; until: number }>();
  if (row && row.n >= 8 && row.until > t) return page("Too many wrong tries. Wait 15 minutes.", 429);
  let p = "";
  try { p = String((await req.formData()).get("p") ?? ""); } catch { return page("Bad login request.", 400); }
  if (!same(await sign(env.SESSION_KEY, p.trim()), await sign(env.SESSION_KEY, env.PASSCODE))) {
    const next = await env.DB.prepare("INSERT INTO tries (ip, n, until) VALUES (?1, 1, ?2) ON CONFLICT(ip) DO UPDATE SET n = CASE WHEN until <= ?3 THEN 1 ELSE n + 1 END, until = ?2 RETURNING n").bind(ip, t + 900, t).first<{ n: number }>();
    if (next && next.n >= 8) return page("Too many wrong tries. Wait 15 minutes.", 429);
    return page("Passcode is not correct.", 401);
  }
  await env.DB.prepare("DELETE FROM tries WHERE ip = ?").bind(ip).run();
  const exp = t + LIFE;
  return new Response(null, { status: 303, headers: { location: "/", "set-cookie": `lab=${exp}.${await sign(env.SESSION_KEY, `${exp}|${env.PASSCODE}`)}; Path=/; Max-Age=${LIFE}; HttpOnly; Secure; SameSite=Lax` } });
}

async function api(req: Request, env: Env, path: string) {
  if (path !== "/api/state") return json({ error: "Not found" }, 404);
  const q = new URL(req.url).searchParams, id = q.get("h") ?? "sample"; // each hotel has its own row
  if (!/^[a-z0-9-]{1,20}$/.test(id)) return json({ error: "Bad hotel" }, 400);
  if (req.method === "GET") {
    const known = Number(q.get("v") ?? -1), r = await env.DB.prepare("SELECT v FROM hotel WHERE id = ?").bind(id).first<{ v: number }>();
    if (!r) return json({ v: 0, data: null });
    if (r.v === known) return json({ v: r.v });
    const full = await env.DB.prepare("SELECT v, data FROM hotel WHERE id = ?").bind(id).first<{ v: number; data: string }>();
    return json({ v: full!.v, data: full!.data });
  }
  if (req.method === "PUT") {
    if (!/^application\/json\b/i.test(req.headers.get("content-type") ?? "")) return json({ error: "JSON only" }, 415);
    const len = Number(req.headers.get("content-length") ?? 0);
    if (Number.isFinite(len) && len > MAX) return json({ error: "Practice data is too big. Reset the hotel." }, 413);
    const text = await req.text(); if (enc.encode(text).byteLength > MAX) return json({ error: "Practice data is too big. Reset the hotel." }, 413);
    let b: { base?: unknown; data?: unknown }; try { b = JSON.parse(text); } catch { return json({ error: "Bad JSON" }, 400); }
    if (typeof b.base !== "number" || !Number.isInteger(b.base) || b.base < 0 || typeof b.data !== "string") return json({ error: "Bad body" }, 400);
    try { const d = JSON.parse(b.data); if (!Array.isArray(d?.rsv) || typeof d?.sysDate !== "string") throw 0; } catch { return json({ error: "Bad state" }, 400); }
    const r = b.base === 0
      ? await env.DB.prepare("INSERT INTO hotel (id, v, data, at) VALUES (?1, 1, ?2, ?3) ON CONFLICT(id) DO NOTHING").bind(id, b.data, new Date().toISOString()).run()
      : await env.DB.prepare("UPDATE hotel SET v = v + 1, data = ?1, at = ?2 WHERE id = ?3 AND v = ?4").bind(b.data, new Date().toISOString(), id, b.base).run();
    return r.meta.changes ? json({ v: b.base + 1 }) : json({ error: "Newer data exists" }, 409);
  }
  return json({ error: "Method not allowed" }, 405);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url); let res: Response;
    if (u.pathname === "/login" && req.method === "POST") res = await login(req, env);
    else if (!(await authed(req, env))) res = u.pathname.startsWith("/api/") ? json({ error: "Login needed" }, 401) : page("", u.pathname === "/" ? 200 : 401);
    else if (u.pathname === "/logout") res = req.method === "POST"
      ? new Response(null, { status: 303, headers: { location: "/", "set-cookie": "lab=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax", "clear-site-data": '"cache", "storage"' } })
      : new Response("Method Not Allowed", { status: 405, headers: { allow: "POST" } });
    else if (u.pathname.startsWith("/api/")) res = await api(req, env, u.pathname);
    else res = await env.ASSETS.fetch(req);
    const h = new Headers(res.headers); h.set("x-robots-tag", "noindex, nofollow"); h.set("x-content-type-options", "nosniff"); h.set("referrer-policy", "no-referrer"); h.set("x-frame-options", "DENY");
    if (!h.has("content-security-policy") && (h.get("content-type") ?? "").includes("text/html")) h.set("content-security-policy", APP_CSP);
    if (res.ok && /^\/(guide|assets)\//.test(u.pathname)) h.set("cache-control", "private, max-age=604800");
    return new Response(res.body, { status: res.status, headers: h });
  },
} satisfies ExportedHandler<Env>;
