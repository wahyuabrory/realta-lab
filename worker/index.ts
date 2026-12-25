// Accounts, one saved copy of each practice hotel, and static files. Everyone gets the app. Saves, the guide of Realta and private hotels need a login.
interface Env { ASSETS: Fetcher; DB: D1Database; PASSCODE: string; SESSION_KEY: string }
const DAY = 86400, LIFE = 60 * DAY, MAX = 1_900_000;
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sign = async (key: string, msg: string) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), enc.encode(msg)));
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const json = (o: unknown, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
const APP_CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const PUBLIC = /^\/(assets\/[\w.-]+|icon\.svg|manifest\.webmanifest)?$/, GUIDE = /^\/(guide|spec)\/\w+\.(json|bin)$/, NAME = /^[a-z0-9-]{2,20}$/;
/** the owner. This account has no row: its password is the secret PASSCODE, so the owner can always get in */
const ADMIN = "admin";
interface Info { id: string; name: string; rooms: number; outlets: number }
interface Me { name: string; admin: boolean; hotels: Info[] }
interface Row { name: string; pass: string; hotels: string; off: number; at: string }
const isJson = (req: Request) => /^application\/json\b/i.test(req.headers.get("content-type") ?? "");
/** passwords are long and random (see newPass), so a keyed hash is enough and stays inside the CPU limit of the free plan */
const hash = (env: Env, name: string, pass: string) => sign(env.SESSION_KEY, `pw|${name}|${pass}`);
/** 12 characters from 32 signs: 60 bits. No l and no o, because they look like 1 and 0 */
const newPass = () => [...crypto.getRandomValues(new Uint8Array(12))].map((x) => "abcdefghijkmnpqrstuvwxyz23456789"[x & 31]).join("").replace(/(.{4})(?=.)/g, "$1-");
/** the hotels of this build (vite.config.ts writes the file); cached per isolate since assets are immutable per deploy */
let cachedHotels: Info[] | null = null;
const hotels = async (req: Request, env: Env) => cachedHotels ?? (cachedHotels = (await (await env.ASSETS.fetch(new URL("/hotel/index.json", req.url))).json()) as Info[]);
const person = (env: Env, name: string) => env.DB.prepare("SELECT * FROM user WHERE name = ?").bind(name).first<Row>();
const meOf = async (req: Request, env: Env, name: string, may: string): Promise<Me> => { const L = await hotels(req, env); return { name, admin: name === ADMIN, hotels: name === ADMIN ? L : L.filter((h) => may.split(" ").includes(h.id)) }; };
/** the password is part of the signature, so a new password ends the old sessions */
const seal = (env: Env, name: string, exp: string, pass: string) => sign(env.SESSION_KEY, `${name}|${exp}|${pass}`);

async function sessionOf(req: Request, env: Env): Promise<{ name: string; hotels: string } | null> {
  const m = /(?:^|; )lab=([a-z0-9-]+)\.(\d+)\.([0-9a-f]{64})(?:$|;)/.exec(req.headers.get("cookie") ?? "");
  if (!m || Number(m[2]) <= Date.now() / 1000) return null;
  const u = m[1] === ADMIN ? { pass: env.PASSCODE, hotels: "", off: 0 } : await person(env, m[1]!);
  return u && !u.off && same(await seal(env, m[1]!, m[2]!, u.pass), m[3]!) ? { name: m[1]!, hotels: u.hotels } : null;
}

async function whoami(req: Request, env: Env): Promise<Me | null> {
  const s = await sessionOf(req, env);
  return s ? meOf(req, env, s.name, s.hotels) : null;
}

async function login(req: Request, env: Env) {
  const ip = await sign(env.SESSION_KEY, req.headers.get("cf-connecting-ip") ?? "local"), t = Math.floor(Date.now() / 1000), wait = () => json({ error: "Too many wrong tries. Wait 15 minutes" }, 429);
  const row = await env.DB.prepare("SELECT n, until FROM tries WHERE ip = ?").bind(ip).first<{ n: number; until: number }>();
  if (row && row.n >= 8 && row.until > t) return wait();
  const b = (await req.json().catch(() => null)) as { name?: unknown; pass?: unknown } | null, name = String(b?.name ?? "").trim().toLowerCase(), pass = String(b?.pass ?? "").trim();
  const u = name === ADMIN ? { pass: await hash(env, ADMIN, env.PASSCODE), hotels: "", off: 0 } : NAME.test(name) ? await person(env, name) : null;
  if (!u || !same(await hash(env, name, pass), u.pass)) {
    const next = await env.DB.prepare("INSERT INTO tries (ip, n, until) VALUES (?1, 1, ?2) ON CONFLICT(ip) DO UPDATE SET n = CASE WHEN until <= ?3 THEN 1 ELSE n + 1 END, until = ?2 RETURNING n").bind(ip, t + 900, t).first<{ n: number }>();
    return next && next.n >= 8 ? wait() : json({ error: "Username or password is not correct" }, 401);
  }
  if (u.off) return json({ error: "This account is off. Ask the admin" }, 403);
  if (row) await env.DB.prepare("DELETE FROM tries WHERE ip = ?").bind(ip).run();
  const exp = String(t + LIFE), res = json(await meOf(req, env, name, u.hotels));
  res.headers.set("set-cookie", `lab=${name}.${exp}.${await seal(env, name, exp, name === ADMIN ? env.PASSCODE : u.pass)}; Path=/; Max-Age=${LIFE}; HttpOnly; Secure; SameSite=Lax`);
  return res;
}
const logout = () => { const res = json({ ok: true }); res.headers.set("set-cookie", "lab=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"); res.headers.set("clear-site-data", '"cache"'); return res; };

/** only for the admin. The password goes back one time and the database keeps only its hash */
async function users(req: Request, env: Env) {
  if (req.method === "GET") return json((await env.DB.prepare("SELECT name, hotels, off, at FROM user ORDER BY name").all<Row>()).results.map((u) => ({ name: u.name, hotels: u.hotels.split(" "), off: !!u.off, at: u.at })));
  const b = (await req.json().catch(() => null)) as { name?: unknown; hotels?: unknown; off?: unknown; reset?: unknown } | null, name = String(b?.name ?? "");
  if (!b || !NAME.test(name) || name === ADMIN) return json({ error: "Use 2 to 20 small letters, numbers or hyphens for the username. The name admin is not free" }, 400);
  const known = (await hotels(req, env)).map((h) => h.id), may = Array.isArray(b.hotels) ? known.filter((h) => (b.hotels as unknown[]).includes(h)) : null;
  if (may && !may.length) return json({ error: "Choose one hotel or more" }, 400);
  if (req.method === "POST") {
    if (!may) return json({ error: "Choose one hotel or more" }, 400);
    const pass = newPass(), r = await env.DB.prepare("INSERT INTO user (name, pass, hotels, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(name) DO NOTHING").bind(name, await hash(env, name, pass), may.join(" "), new Date().toISOString()).run();
    return r.meta.changes ? json({ name, pass }) : json({ error: `Username ${name} exists already` }, 409);
  }
  if (req.method === "PATCH") {
    const pass = b.reset === true ? newPass() : undefined;
    const r = await env.DB.prepare("UPDATE user SET pass = COALESCE(?2, pass), hotels = COALESCE(?3, hotels), off = COALESCE(?4, off) WHERE name = ?1").bind(name, pass ? await hash(env, name, pass) : null, may?.join(" ") ?? null, typeof b.off === "boolean" ? Number(b.off) : null).run();
    return r.meta.changes ? json({ name, pass }) : json({ error: "User not found" }, 404);
  }
  return json({ error: "Method not allowed" }, 405);
}

async function api(req: Request, env: Env, path: string) {
  if (req.method !== "GET" && !isJson(req)) return json({ error: "JSON only" }, 415); // a form on another site cannot send JSON
  if (path === "/api/login" && req.method === "POST") return login(req, env);
  if (path === "/api/logout" && req.method === "POST") return logout();
  const me = await whoami(req, env);
  if (path === "/api/me") return json({ me });
  if (!me) return json({ error: "Login needed" }, 401);
  if (path === "/api/users") return me.admin ? users(req, env) : json({ error: "Only the admin can do this" }, 403);
  if (path !== "/api/state") return json({ error: "Not found" }, 404);
  const q = new URL(req.url).searchParams, id = q.get("h") ?? "sample"; // each hotel has its own row
  if ((q.get("u") ?? me.name) !== me.name) return json({ error: "Another person logged in" }, 401); // another tab changed the account
  if (!me.hotels.some((h) => h.id === id)) return json({ error: "Your account cannot open this hotel" }, 403);
  if (req.method === "GET") {
    const known = Number(q.get("v") ?? -1);
    if (known < 0) {
      const full = await env.DB.prepare("SELECT v, data FROM hotel WHERE id = ?").bind(id).first<{ v: number; data: string }>();
      return full ? json({ v: full.v, data: full.data }) : json({ v: 0, data: null });
    }
    const r = await env.DB.prepare("SELECT v FROM hotel WHERE id = ?").bind(id).first<{ v: number }>();
    if (!r) return json({ v: 0, data: null });
    if (r.v === known) return json({ v: r.v });
    const full = await env.DB.prepare("SELECT v, data FROM hotel WHERE id = ?").bind(id).first<{ v: number; data: string }>();
    return json({ v: full!.v, data: full!.data });
  }
  if (req.method === "PUT") {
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
    const u = new URL(req.url), path = u.pathname, own = /^\/hotel\/([a-z0-9-]+)\.json$/.exec(path)?.[1]; let res: Response;
    // a list of what is open. An unknown or encoded path gets nothing, so no spelling of a private path can pass
    if (path.startsWith("/api/")) res = await api(req, env, path);
    else if (PUBLIC.test(path)) res = await env.ASSETS.fetch(req);
    else if (!own && !GUIDE.test(path)) res = json({ error: "Not found" }, 404);
    else if (own) { const me = await whoami(req, env); res = !me ? json({ error: "Login needed" }, 401) : !me.hotels.some((x) => x.id === own) ? json({ error: "Your account cannot open this hotel" }, 403) : await env.ASSETS.fetch(req); }
    else { const s = await sessionOf(req, env); res = !s ? json({ error: "Login needed" }, 401) : await env.ASSETS.fetch(req); }
    const h = new Headers(res.headers); h.set("x-robots-tag", "noindex, nofollow"); h.set("x-content-type-options", "nosniff"); h.set("referrer-policy", "no-referrer"); h.set("x-frame-options", "DENY");
    if (!h.has("content-security-policy") && (h.get("content-type") ?? "").includes("text/html")) h.set("content-security-policy", APP_CSP);
    if (own) h.set("cache-control", "no-store"); else if (res.ok && /^\/(guide|spec|assets)\//.test(path)) h.set("cache-control", "private, max-age=604800");
    return new Response(res.body, { status: res.status, headers: h });
  },
} satisfies ExportedHandler<Env>;
