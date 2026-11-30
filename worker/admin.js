/*
 * Admin API: edit the product catalogue from /admin.
 *
 *   GET  /api/admin/catalogue   current products, categories and image list (read from GitHub)
 *   POST /api/admin/products    save the full product list (+ new images) as ONE commit to GitHub
 *   GET  /api/admin/status      latest "Build and deploy" workflow runs
 *
 * How a save goes live: the commit changes assets/js/data.js (and assets/img/*), the GitHub Action
 * in .github/workflows/deploy.yml runs `npm run build` + `npm run check` and deploys. About 2 minutes.
 *
 * Login: Cloudflare Access guards /admin* and /api/admin/* (setup: README, "Admin panel").
 * This file verifies the Access JWT itself as well, and refuses everything if Access isn't configured,
 * so the API is never open even if the Access application is deleted or misconfigured.
 *
 * Env: ACCESS_TEAM_DOMAIN (e.g. "nxtcanada.cloudflareaccess.com"), ACCESS_AUD (Access app audience tag),
 *      ADMIN_EMAILS (optional, comma-separated allowlist), GITHUB_REPO ("owner/name"), GITHUB_BRANCH,
 *      GITHUB_TOKEN (secret: fine-grained token, this repo only, Contents read/write + Actions read).
 */
import { CATEGORIES } from "./catalogue.js";

const DATA_PATH = "assets/js/data.js";
const IMG_DIR = "assets/img";
const MAX_ADMIN_BODY = 6_000_000; // a few base64 product photos
const MAX_IMAGE_BYTES = 1_500_000;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

export async function handleAdmin(request, env, url) {
  // CSRF: writes must come from the admin page itself. The data.js sha isn't a secret (public repo),
  // and a cross-site text/plain POST skips the CORS preflight, so check Origin before anything else.
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (request.headers.get("origin") !== url.origin) return json({ error: "Cross-site request refused." }, 403);
    if (!(request.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "Expected JSON." }, 415);
  }
  const who = await accessUser(request, env);
  if (!who.ok) return json({ error: who.error }, who.status);
  const p = url.pathname, m = request.method;
  if (p === "/api/admin/me" && m === "GET") return json({ email: who.email });
  if (p === "/api/admin/catalogue" && m === "GET") return catalogue(env);
  if (p === "/api/admin/products" && m === "POST") return saveProducts(request, env);
  if (p === "/api/admin/status" && m === "GET") return deployStatus(env);
  return json({ error: "Not found" }, 404);
}

/* ---------- Cloudflare Access JWT ---------- */

const b64urlBytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
const b64urlJson = (s) => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));

let jwksCache = { url: "", at: 0, keys: [] };
async function accessKeys(teamDomain) {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  if (jwksCache.url === url && Date.now() - jwksCache.at < 10 * 60e3) return jwksCache.keys;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Access certs: HTTP ${res.status}`);
  jwksCache = { url, at: Date.now(), keys: (await res.json()).keys || [] };
  return jwksCache.keys;
}

/** Verifies an RS256 JWT against a JWKS. Returns the payload, or throws. Exported for tests. */
export async function verifyJwt(token, { keys, aud, iss, now = Date.now() / 1000 }) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("malformed token");
  const header = b64urlJson(parts[0]);
  const payload = b64urlJson(parts[1]);
  if (header.alg !== "RS256") throw new Error("unexpected alg");
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("unknown key");
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error("bad signature");
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(aud)) throw new Error("wrong audience");
  if (payload.iss !== iss) throw new Error("wrong issuer");
  if (typeof payload.exp !== "number" || payload.exp < now - 30) throw new Error("expired");
  if (typeof payload.nbf === "number" && payload.nbf > now + 30) throw new Error("not yet valid");
  return payload;
}

export async function accessUser(request, env) {
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return { ok: false, status: 503, error: "Admin login is not set up yet (ACCESS_TEAM_DOMAIN / ACCESS_AUD)." };
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return { ok: false, status: 401, error: "Not signed in." };
  try {
    const team = env.ACCESS_TEAM_DOMAIN.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    const payload = await verifyJwt(token, { keys: await accessKeys(team), aud: env.ACCESS_AUD, iss: `https://${team}` });
    const email = String(payload.email || "").toLowerCase();
    const allow = String(env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
    if (allow.length && !allow.includes(email)) return { ok: false, status: 403, error: "This account is not an admin." };
    return { ok: true, email };
  } catch (e) {
    console.warn("admin auth:", e.message);
    return { ok: false, status: 401, error: "Sign-in expired or invalid. Reload the page." };
  }
}

/* ---------- GitHub ---------- */

function gh(env) {
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) throw new AdminError(503, "GitHub is not connected yet (GITHUB_TOKEN / GITHUB_REPO).");
  const base = `https://api.github.com/repos/${env.GITHUB_REPO}`;
  return async (path, init = {}) => {
    const res = await fetch(base + path, {
      ...init,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28", "user-agent": "nxt-admin", ...(init.body ? { "content-type": "application/json" } : {})
      }
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const err = new AdminError(res.status === 409 || res.status === 422 ? 409 : 502, `GitHub ${init.method || "GET"} ${path}: ${res.status} ${data?.message || ""}`.trim());
      err.github = res.status;
      throw err;
    }
    return data;
  };
}

class AdminError extends Error { constructor(status, message) { super(message); this.status = status; } }

const fromB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
const branch = (env) => env.GITHUB_BRANCH || "main";

async function readData(api, env) {
  const f = await api(`/contents/${DATA_PATH}?ref=${encodeURIComponent(branch(env))}`);
  return { sha: f.sha, text: fromB64(f.content) };
}

async function listImages(api, env) {
  const items = await api(`/contents/${IMG_DIR}?ref=${encodeURIComponent(branch(env))}`);
  return items.filter((i) => i.type === "file" && /\.(jpe?g|png|webp|svg)$/i.test(i.name)).map((i) => i.name).sort();
}

/* ---------- data.js <-> product list ---------- */

const START = "window.NXT_PRODUCTS = [\n";
const END = "\n];\n";

/** Splits data.js into [before, productsSource, after]. Exported for tests. */
export function splitData(text) {
  const t = text.replace(/\r\n/g, "\n");
  const s = t.indexOf(START);
  if (s < 0) throw new AdminError(500, "data.js: products list not found");
  const e = t.indexOf(END, s);
  if (e < 0) throw new AdminError(500, "data.js: end of products list not found");
  return [t.slice(0, s + START.length), t.slice(s + START.length, e), t.slice(e)];
}

const LONG = ["tagline", "desc"];
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));
const val = (v) => JSON.stringify(v);

/** Writes the products in the same layout as the hand-written file. Exported for tests. */
export function serializeProducts(products) {
  return products.map((p) => {
    const short = Object.keys(p).filter((k) => !LONG.includes(k) && p[k] !== undefined);
    const long = LONG.filter((k) => p[k] !== undefined);
    const lines = [`  { ${short.map((k) => `${key(k)}: ${val(p[k])}`).join(", ")}${long.length ? "," : ""}`];
    long.forEach((k, i) => lines.push(`    ${key(k)}: ${val(p[k])}${i < long.length - 1 ? "," : ""}`));
    lines[lines.length - 1] += " }";
    return lines.join("\n");
  }).join(",\n");
}

// same phrases scripts/build.mjs refuses, so a bad edit is caught here instead of failing the deploy
const FORBIDDEN = [/made in canada/i, /pharmaceutical[- ]grade/i, /health canada approved/i, /(?<!not )for human use/i];

/** Validates and normalises the product list sent by /admin. Exported for tests. */
export function validateProducts(list, { categories, images }) {
  if (!Array.isArray(list) || !list.length || list.length > 300) throw new AdminError(400, "Product list is empty or too long.");
  const seen = new Set();
  const str = (p, k, max, required) => {
    const v = p[k] == null ? "" : String(p[k]).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (required && !v) throw new AdminError(400, `${p.id || "new product"}: ${k} is required.`);
    if (v.length > max) throw new AdminError(400, `${p.id}: ${k} is longer than ${max} characters.`);
    const bad = FORBIDDEN.find((re) => re.test(v));
    if (bad) throw new AdminError(400, `${p.id}: ${k} contains a phrase the site doesn't allow (${bad.source}).`);
    return v;
  };
  return list.map((raw) => {
    if (!raw || typeof raw !== "object") throw new AdminError(400, "Bad product entry.");
    const id = String(raw.id || "");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 40) throw new AdminError(400, `Product id "${id}" must be lowercase letters, digits and dashes.`);
    if (seen.has(id)) throw new AdminError(400, `Two products use the id "${id}".`);
    seen.add(id);
    const price = Math.round(Number(raw.price) * 100) / 100; // 19.99 * 100 is 1998.999..., so compare loosely
    if (!Number.isFinite(price) || price < 0 || price > 100000 || Math.abs(Number(raw.price) - price) > 1e-9) throw new AdminError(400, `${id}: price must be a number with at most 2 decimals.`);
    if (!categories.includes(raw.cat)) throw new AdminError(400, `${id}: unknown category "${raw.cat}".`);
    const cap = String(raw.cap || "#9aa0a8");
    if (!/^#[0-9a-f]{6}$/i.test(cap)) throw new AdminError(400, `${id}: cap colour must look like #2f7fd8.`);
    const out = { id, name: str(raw, "name", 60, true), size: str(raw, "size", 20, true), price, cat: raw.cat, cap: cap.toLowerCase() };
    if (raw.img) {
      if (!/^[a-z0-9][a-z0-9._-]*\.(jpe?g|png|webp|svg)$/i.test(raw.img) || !images.includes(raw.img)) throw new AdminError(400, `${id}: image "${raw.img}" not found in assets/img.`);
      out.img = raw.img;
    }
    if (raw.best === true) out.best = true;
    for (const k of Object.keys(raw)) {
      // keep any other field the site uses that this editor doesn't know about
      if (!(k in out) && !["img", "best", "tagline", "desc"].includes(k) && raw[k] != null && typeof raw[k] !== "object") out[k] = raw[k];
    }
    out.tagline = str(raw, "tagline", 120, false);
    out.desc = str(raw, "desc", 2000, true);
    return out;
  });
}

/* ---------- handlers ---------- */

async function catalogue(env) {
  try {
    const api = gh(env);
    const [data, images] = await Promise.all([readData(api, env), listImages(api, env)]);
    const [before, source] = splitData(data.text);
    // category display names, read from the NXT_CATEGORIES list above the products
    const names = Object.fromEntries([...before.slice(before.indexOf("window.NXT_CATEGORIES")).matchAll(/{ id: "([a-z0-9-]+)", name: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
    const categories = Object.keys(CATEGORIES).map((id) => ({ id, name: names[id] || id }));
    return json({ sha: data.sha, source: `[${source}]`, categories, images });
  } catch (e) { return fail(e); }
}

async function saveProducts(request, env) {
  try {
    const len = +request.headers.get("content-length") || 0;
    if (len > MAX_ADMIN_BODY) throw new AdminError(413, "Upload is too large. Use smaller photos.");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") throw new AdminError(400, "Bad request.");
    const api = gh(env);

    const [data, images] = await Promise.all([readData(api, env), listImages(api, env)]);
    if (body.sha !== data.sha) throw new AdminError(409, "The catalogue changed since you opened it (another save, or a code change). Reload and make your edit again.");

    // new photos
    const uploads = [];
    for (const img of Array.isArray(body.images) ? body.images.slice(0, 10) : []) {
      const name = String(img?.name || "").toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]*\.(jpg|png|webp)$/.test(name)) throw new AdminError(400, `Bad image name "${name}".`);
      const b64 = String(img.base64 || "").replace(/^data:[^,]*,/, "");
      if (!/^[A-Za-z0-9+/]+=*$/.test(b64) || b64.length * 0.75 > MAX_IMAGE_BYTES) throw new AdminError(400, `${name}: image must be under 1.5 MB.`);
      uploads.push({ name, b64 });
      if (!images.includes(name)) images.push(name);
    }

    const products = validateProducts(body.products, { categories: Object.keys(CATEGORIES), images });
    const [before, oldSource, after] = splitData(data.text);
    const newSource = serializeProducts(products);
    if (newSource === oldSource && !uploads.length) return json({ ok: true, unchanged: true });

    const summary = String(body.summary || "").replace(/[^\w .,:;$#()+/&'-]/g, "").slice(0, 120).trim();
    const commit = await commitFiles(api, env, [
      ...uploads.map((u) => ({ path: `${IMG_DIR}/${u.name}`, content: u.b64, encoding: "base64" })),
      { path: DATA_PATH, content: before + newSource + after, encoding: "utf-8" }
    ], `admin: ${summary || "update products"}\n\nSaved from nxtcanada.ca/admin.`);
    return json({ ok: true, commit: commit.sha, url: commit.html_url });
  } catch (e) { return fail(e); }
}

// one commit for data.js + photos, so the deploy never sees a product without its image
async function commitFiles(api, env, files, message) {
  const ref = `heads/${branch(env)}`;
  const head = await api(`/git/ref/${ref}`);
  const parent = await api(`/git/commits/${head.object.sha}`);
  const tree = [];
  for (const f of files) {
    const blob = await api("/git/blobs", { method: "POST", body: JSON.stringify({ content: f.content, encoding: f.encoding }) });
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const newTree = await api("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: parent.tree.sha, tree }) });
  const commit = await api("/git/commits", { method: "POST", body: JSON.stringify({
    message, tree: newTree.sha, parents: [head.object.sha],
    author: { name: "NXT Admin", email: "admin@nxtcanada.ca", date: new Date().toISOString() }
  }) });
  await api(`/git/refs/${ref}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
  return { sha: commit.sha, html_url: `https://github.com/${env.GITHUB_REPO}/commit/${commit.sha}` };
}

async function deployStatus(env) {
  try {
    const api = gh(env);
    const r = await api(`/actions/workflows/deploy.yml/runs?branch=${encodeURIComponent(branch(env))}&per_page=5`);
    return json({ runs: (r.workflow_runs || []).map((x) => ({
      status: x.status, conclusion: x.conclusion, url: x.html_url, at: x.created_at, title: x.display_title, sha: x.head_sha
    })) });
  } catch (e) { return fail(e); }
}

function fail(e) {
  if (e instanceof AdminError) {
    if (e.status >= 500) console.error(e.message);
    const msg = e.github === 422 || e.github === 409 ? "Someone else saved at the same moment. Reload and try again." : e.message;
    return json({ error: msg }, e.status);
  }
  console.error(e);
  return json({ error: "Something went wrong saving to GitHub. Nothing was changed." }, 500);
}
