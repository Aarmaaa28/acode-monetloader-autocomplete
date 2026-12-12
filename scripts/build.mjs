#!/usr/bin/env node
// bundle src/main.js with its data, pack plugin.zip
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await mkdir(path.join(root, "dist"), { recursive: true });
await build({
  entryPoints: [path.join(root, "src/main.js")],
  outfile: path.join(root, "dist/main.js"),
  bundle: true,
  format: "iife",
  target: ["chrome80"],
  minify: true,
  legalComments: "none",
  logLevel: "warning",
});
const out = path.join(root, "plugin.zip");
await rm(out, { force: true });
execFileSync("zip", ["-q", "-j", out,
  "plugin.json", "readme.md", "changelogs.md", "icon.png", "LICENSE",
  path.join(root, "dist/main.js")], { cwd: root });
await rm(path.join(root, "dist"), { recursive: true, force: true });
const version = JSON.parse(await readFile(path.join(root, "plugin.json"), "utf8")).version;
console.log(`  plugin.zip v${version} ${((await stat(out)).size / 1024).toFixed(1)} KB`);
