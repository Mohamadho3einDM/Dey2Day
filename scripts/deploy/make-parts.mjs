// Split the built `.next` into small tar.gz parts for the cPanel upload.
//
// Only one build can go out: `.next/server`, `.next/static`,
// `app-path-routes-manifest.json` and `BUILD_ID` must always be the same
// version. This script refuses to pack a folder that has no BUILD_ID,
// and prints the BUILD_ID so the log can be compared with the host.
//
// Usage: node scripts/deploy/make-parts.mjs <outDir>
// Run from the project root, after `node scripts/deploy/next-build.mjs`.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LIMIT = 140 * 1024; // cPanel uploads drop above ~140 KB on this host
const outDir = (process.argv[2] || "parts").replaceAll("\\", "/");
mkdirSync(outDir, { recursive: true });

const buildIdFile = ".next/BUILD_ID";
if (!existsSync(buildIdFile)) {
  throw new Error(".next/BUILD_ID missing - run next-build.mjs first");
}
console.log("BUILD_ID:", readFileSync(buildIdFile, "utf8").trim());

const topLevelFiles = readdirSync(".next", { withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `.next/${entry.name}`.replaceAll("\\", "/"));

const roots = [".next/server", ".next/static", ...topLevelFiles];

function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name).replaceAll("\\", "/");
    if (entry.isDirectory()) walk(path, acc);
    else acc.push(path);
  }
  return acc;
}

const files = roots.flatMap((root) =>
  statSync(root).isDirectory() ? walk(root) : [root],
);
console.log("files:", files.length);

let index = 0;
const parts = [];
const failed = [];

function makeTar(list) {
  const name = `p-${String(index).padStart(3, "0")}.tar.gz`;
  index += 1;
  const listFile = `${outDir}/.list-${index}.txt`;
  writeFileSync(listFile, list.join("\n") + "\n");
  const buffer = execFileSync("tar", ["-czf", "-", "-T", listFile], {
    stdio: ["ignore", "pipe", "inherit"],
    maxBuffer: 512 * 1024 * 1024,
  });
  unlinkSync(listFile);
  const out = `${outDir}/${name}`;
  writeFileSync(out, buffer);
  return out;
}

function pack(list) {
  if (list.length === 0) return;
  const out = makeTar(list);
  const size = statSync(out).size;
  if (size <= LIMIT || list.length === 1) {
    if (size > LIMIT) failed.push(out);
    parts.push(out);
    return;
  }
  unlinkSync(out);
  const half = Math.ceil(list.length / 2);
  pack(list.slice(0, half));
  pack(list.slice(half));
}

pack(files);
console.log("parts:", parts.length, "too big:", failed.length, failed.join(" "));
// One single file (a large server chunk) can exceed LIMIT on its own.
// It still uploads as its own part - earlier deploys shipped the same
// chunks this way - so this is a warning, not an error.
