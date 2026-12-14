// Clean webpack build for the shared host.
//
// This host runs `next start` (standalone output) from an uploaded
// `.next` folder. A Turbopack build mixed with webpack files breaks the
// site: chunk names collide and the page never hydrates (language,
// theme, buttons all dead). So the deploy build must be:
//   1. from a deleted `.next` (no leftovers from a previous build),
//   2. webpack only (`next build --webpack`, never bare `next build`),
//   3. verified after it finishes: no Turbopack runtime on disk and a
//      BUILD_ID present. If any check fails, this script exits non-zero
//      and the deploy does not go out.
//
// Usage: node scripts/deploy/next-build.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

rmSync(join(root, ".next"), { recursive: true, force: true });
console.log("removed old .next");

const nextBin = join(root, "node_modules", "next", "dist", "bin", "next");
execFileSync(process.execPath, [nextBin, "build", "--webpack"], {
  cwd: root,
  stdio: "inherit",
});

const buildIdFile = join(root, ".next", "BUILD_ID");
if (!existsSync(buildIdFile)) throw new Error(".next/BUILD_ID missing after build");
const buildId = readFileSync(buildIdFile, "utf8").trim();
if (!buildId) throw new Error(".next/BUILD_ID is empty after build");

const staticChunks = join(root, ".next", "static", "chunks");
const chunks = existsSync(staticChunks) ? readdirSync(staticChunks) : [];
const turbopack = chunks.filter((name) => name.includes("turbopack"));
if (turbopack.length > 0) {
  throw new Error(`Turbopack chunk(s) in build: ${turbopack.join(", ")}`);
}

const serverChunks = join(root, ".next", "server", "chunks");
const serverFiles = existsSync(serverChunks) ? readdirSync(serverChunks) : [];
const turboRuntime = serverFiles.filter((name) => name.includes("turbopack"));
if (turboRuntime.length > 0) {
  throw new Error(`Turbopack runtime in build: ${turboRuntime.join(", ")}`);
}

console.log(`clean webpack build ok, BUILD_ID=${buildId}, static chunks=${chunks.length}`);
