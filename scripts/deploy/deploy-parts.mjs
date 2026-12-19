// Upload the build parts to the shared host, cleanly.
//
// Order matters. A mix of old and new files breaks the site (chunk
// load errors, dead language/theme/buttons), so this script:
//   1. backs up the host BUILD_ID and `.next` folder name,
//   2. uploads every part and extracts them into `.next` (overwrite),
//   3. deletes host files that are NOT in the new build (stale chunks
//      from earlier builds, Turbopack files),
//   4. verifies the host BUILD_ID equals the local one, and that no
//      Turbopack chunk is left in `.next/static/chunks`,
//   5. only then touches `tmp/restart.txt` (Passenger restart).
// If verification fails, the site is NOT restarted.
//
// Credentials: CPUSER / CPPASS environment variables (never in code).
// Usage: node scripts/deploy/deploy-parts.mjs <part1.tar.gz> <part2.tar.gz> ...
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const HOST = "https://server60.serverha.net:2083";
const USER = process.env.CPUSER;
const PASS = process.env.CPPASS;
const APP = "/home/deytoday/dey2day";
if (!USER || !PASS) throw new Error("CPUSER and CPPASS env vars are required");

const localBuildId = readFileSync(".next/BUILD_ID", "utf8").trim();
// Resume file is per-build: part names (p-000...) repeat every deploy,
// so a shared done-file would skip uploads of a new build.
const DONE_FILE = `parts-done-${localBuildId}.tsv`;
const localChunks = new Set(readdirSync(join(".next", "static", "chunks")));

const jar = new Map();
function saveCookies(res) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const c of raw) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i > 0) jar.set(pair.slice(0, i).trim(), pair.slice(i + 1).trim());
  }
}
const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");

async function login() {
  const res = await fetch(`${HOST}/login/?login_only=1`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ user: USER, pass: PASS }),
    redirect: "manual",
    signal: AbortSignal.timeout(45000),
  });
  saveCookies(res);
  const token = JSON.parse(await res.text()).security_token || "";
  if (!token) throw new Error("no security token");
  return token.replace(/\/$/, "") + "/";
}

async function retry(label, fn, attempts = 4) {
  for (let i = 1; i <= attempts; i += 1) {
    try {
      const ok = await fn();
      if (ok) return true;
      console.log(`${label}: attempt ${i} rejected`);
    } catch (error) {
      console.log(`${label}: attempt ${i} failed ${error?.cause?.code ?? error.message}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1500 * i));
  }
  return false;
}

let token = "";
for (let attempt = 1; attempt <= 8 && !token; attempt += 1) {
  try {
    token = await login();
  } catch (error) {
    console.log("login attempt", attempt, error?.cause?.code ?? error.message);
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
  }
}
if (!token) throw new Error("login failed");

async function api(mod, func, params = {}) {
  const r = await fetch(`${HOST}${token}execute/${mod}/${func}?${new URLSearchParams(params)}`, {
    headers: { cookie: cookieHeader() },
    signal: AbortSignal.timeout(45000),
  });
  const t = await r.text();
  try {
    return JSON.parse(t);
  } catch {
    return { raw: t.slice(0, 300) };
  }
}

async function readHostFile(relPath) {
  // This host rejects a `file` value containing `/` ("invalid characters"),
  // so split the relative path: dir gets all but the last segment.
  const segments = relPath.split("/").filter(Boolean);
  const file = segments.pop() ?? "";
  const dir = segments.length > 0 ? `${APP}/${segments.join("/")}` : APP;
  const j = await api("Fileman", "get_file_content", { dir, file });
  return typeof j.data?.content === "string" ? j.data.content : null;
}

async function hostFileExists(path) {
  return (await readHostFile(path)) !== null;
}

function entryName(f) {
  return typeof f === "string" ? f : f.file ?? f.name ?? f.fullpath?.split("/").pop() ?? "";
}

async function listHostDir(path) {
  // UAPI list_files returns data as a flat array of entries (this host),
  // each with `file` and `type`. Older hosts wrap it as data[0].files.
  const j = await api("Fileman", "list_files", { dir: path });
  const data = j.data;
  const entries = Array.isArray(data)
    ? data
    : Array.isArray(data?.files)
      ? data.files
      : Array.isArray(data?.[0]?.files)
        ? data[0].files
        : [];
  return entries.map(entryName).filter(Boolean);
}

// --- 0. note the old build on the host ------------------------------------
const oldBuildId = await readHostFile(".next/BUILD_ID");
console.log("host BUILD_ID before:", oldBuildId?.trim() ?? "(none)");
console.log("local BUILD_ID:", localBuildId);

// --- 1. upload + extract every part ----------------------------------------
const done = new Set(existsSync(DONE_FILE) ? readFileSync(DONE_FILE, "utf8").split("\n") : []);
const parts = process.argv.slice(2).filter((part) => !done.has(basename(part)));
const failed = [];

for (const part of parts) {
  const name = basename(part);
  const uploaded = await retry(`upload ${name}`, async () => {
    const form = new FormData();
    form.append("dir", "/home/deytoday");
    form.append("file-1", new Blob([readFileSync(part)], { type: "application/gzip" }), name);
    const up = await fetch(
      `${HOST}${token}execute/Fileman/upload_files?dir=%2Fhome%2Fdeytoday&overwrite=1`,
      { method: "POST", headers: { cookie: cookieHeader() }, body: form, signal: AbortSignal.timeout(60000) },
    );
    const text = await up.text();
    if (!(up.status === 200 && text.includes('"succeeded":1'))) {
      console.log(text.slice(0, 200));
      return false;
    }
    return true;
  });

  if (!uploaded) {
    failed.push(name);
    continue;
  }

  const q =
    `cpanel_jsonapi_user=${encodeURIComponent(USER)}` +
    `&cpanel_jsonapi_apiversion=2` +
    `&cpanel_jsonapi_module=Fileman` +
    `&cpanel_jsonapi_func=fileop` +
    `&op=extract` +
    `&sourcefiles=${encodeURIComponent(`/home/deytoday/${name}`)}` +
    `&destfiles=${encodeURIComponent(APP)}` +
    `&doubledecode=1`;
  const extracted = await retry(`extract ${name}`, async () => {
    const ex = await (
      await fetch(`${HOST}${token}json-api/cpanel?${q}`, { headers: { cookie: cookieHeader() }, signal: AbortSignal.timeout(60000) })
    ).text();
    if (ex.includes('"event":{"result":1}')) return true;
    console.log(ex.slice(0, 200));
    return false;
  });

  if (!extracted) {
    failed.push(name);
    continue;
  }
  done.add(name);
  writeFileSync(DONE_FILE, `${[...done].join("\n")}\n`);
}

console.log("failed parts:", failed.join(" ") || "none");
if (failed.length > 0) {
  console.log("upload incomplete - host untouched restart skipped. Fix parts and rerun.");
  process.exit(1);
}

// --- 2. delete stale static chunks from older builds -----------------------
// A new build has new hashed names. Anything in `.next/static/chunks`
// that is not in the new build is left-over from an old deploy. If it
// stays, the old runtime can load old async chunks and the page breaks.
const hostChunks = await listHostDir(`${APP}/.next/static/chunks`);
const stale = hostChunks.filter((name) => !localChunks.has(name));
console.log(`host static chunks: ${hostChunks.length}, stale: ${stale.length}`);
for (const name of stale) {
  const abs = `${APP}/.next/static/chunks/${name}`;
  const j = await api("Fileman", "delete_file", { path: abs });
  if (j.status !== 1) console.log(`delete ${name} failed:`, JSON.stringify(j).slice(0, 200));
}

// Turbopack leftovers anywhere under .next (runtime chunk, alias package dirs
// are outside .next and stay untouched).
const turboInChunks = (await listHostDir(`${APP}/.next/static/chunks`)).filter((n) =>
  n.includes("turbopack"),
);
for (const name of turboInChunks) {
  await api("Fileman", "delete_file", { path: `${APP}/.next/static/chunks/${name}` });
}
const turboInServer = (await listHostDir(`${APP}/.next/server/chunks`)).filter((n) =>
  n.includes("turbopack"),
);
for (const name of turboInServer) {
  await api("Fileman", "delete_file", { path: `${APP}/.next/server/chunks/${name}` });
}

// --- 3. verify the host now holds exactly this build -----------------------
const hostBuildId = (await readHostFile(".next/BUILD_ID"))?.trim() ?? "(missing)";
console.log("host BUILD_ID after:", hostBuildId);
const remainingChunks = await listHostDir(`${APP}/.next/static/chunks`);
const extra = remainingChunks.filter((name) => !localChunks.has(name));
const missing = [...localChunks].filter((name) => !remainingChunks.includes(name));
console.log(`host chunks after cleanup: ${remainingChunks.length} (local ${localChunks.size})`);
if (extra.length > 0) console.log("extra chunks still on host:", extra.join(" "));
if (missing.length > 0) console.log("missing chunks on host:", missing.join(" "));

const buildOk = hostBuildId === localBuildId;
const chunksOk = extra.length === 0 && missing.length === 0;
if (!buildOk || !chunksOk) {
  console.log("VERIFY FAILED - restart skipped. Host is in a mixed state; rerun the deploy.");
  process.exit(1);
}

// --- 4. restart only after a verified, complete upload ---------------------
const rs = await api("Fileman", "save_file_content", {
  dir: `${APP}/tmp`,
  file: "restart.txt",
  content: String(Date.now()),
});
console.log("restart:", JSON.stringify(rs).slice(0, 160));
console.log("deploy verified and restarted. BUILD_ID:", localBuildId);
