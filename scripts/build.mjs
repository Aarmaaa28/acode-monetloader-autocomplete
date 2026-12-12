#!/usr/bin/env node
// bundle src/main.js (data included) and pack plugin.zip
import { build, context } from "esbuild";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const watch = process.argv.includes("--watch");
const options = {
  entryPoints: [path.join(root, "src/main.js")],
  outfile: path.join(root, "dist/main.js"),
  bundle: true,
  format: "iife",
  target: ["chrome80"],
  minify: !watch,
  legalComments: "none",
  logLevel: "warning",
};

await mkdir(path.join(root, "dist"), { recursive: true });
if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log("  watching for changes / menunggu perubahan...");
} else {
  await build(options);
  const files = ["plugin.json", "readme.md", "changelogs.md", "icon.png", "LICENSE"];
  const present = [];
  for (const name of files) {
    try {
      await stat(path.join(root, name));
      present.push(name);
    } catch {
      console.warn("  skipping, not found / lewati, tidak ada:", name);
    }
  }
  const out = path.join(root, "plugin.zip");
  await rm(out, { force: true });
  execFileSync("zip", ["-q", "-j", out, ...present, path.join(root, "dist/main.js")], { cwd: root });
  await rm(path.join(root, "dist"), { recursive: true, force: true });
  const version = JSON.parse(await readFile(path.join(root, "plugin.json"), "utf8")).version;
  console.log(`  plugin.zip v${version} ${((await stat(out)).size / 1024).toFixed(1)} KB`);
}
