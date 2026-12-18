import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const file = resolve("node_modules/next/dist/build/webpack/plugins/next-font-manifest-plugin.js");
let src = readFileSync(file, "utf8");

const oldCheck = "if (mod == null ? void 0 : (_mod_request = mod.request) == null ? void 0 : _mod_request.includes('/next-font-loader/index.js?')) {";
const newCheck = "if (mod == null ? void 0 : (_mod_request = mod.request) == null ? void 0 : (_mod_request.includes('/next-font-loader/index.js?') || _mod_request.includes('\\\\next-font-loader\\\\index.js?'))) {";

if (src.includes(newCheck)) {
  console.log("next-font-manifest plugin already patched");
  process.exit(0);
}
if (!src.includes(oldCheck)) {
  console.error("target pattern not found; skipping patch");
  process.exit(0);
}
src = src.replace(oldCheck, newCheck);
writeFileSync(file, src, "utf8");
console.log("patched next-font-manifest plugin for Windows paths");