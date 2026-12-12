#!/usr/bin/env node

import { build, context, transform } from "esbuild";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const watch = process.argv.includes("--watch");

const options = {
  entryPoints: [path.join(root, "src/main.js")],
  outfile: path.join(dist, "main.js"),
  bundle: true,
  format: "iife",
  target: ["chrome80"],
  minify: !watch,
  legalComments: "none",
  logLevel: "warning",

  plugins: [{
    name: "css-text",
    setup(builder) {
      builder.onLoad({ filter: /\.css$/ }, async (args) => {
        const css = await transform(await readFile(args.path, "utf8"), { loader: "css", minify: true });
        return { loader: "text", contents: css.code };
      });
    },
  }],
};

async function zip() {
  const manifest = JSON.parse(await readFile(path.join(root, "plugin.json"), "utf8"));
  const present = [];
  for (const name of ["plugin.json", "readme.md", "changelogs.md", "icon.png", "LICENSE"]) {
    try {
      await stat(path.join(root, name));
      present.push(name);
    } catch (err) {
      console.warn("  skipping, not found / lewati, tidak ada:", name);
    }
  }
  const out = path.join(root, "plugin.zip");
  await rm(out, { force: true });
  execFileSync("zip", ["-q", "-j", out, ...present, path.join(dist, "main.js")], { cwd: root });
  await rm(dist, { recursive: true, force: true });
  const size = (await stat(out)).size;
  console.log(`  plugin.zip v${manifest.version} ${(size / 1024).toFixed(1)} KB`);
}

async function run() {
  await mkdir(dist, { recursive: true });
  if (watch) {
    const ctx = await context(options);
    await ctx.watch();
    console.log("  watching for changes / menunggu perubahan...");
    return;
  }
  const result = await build(options);
  if (result.errors.length) process.exit(1);
  await zip();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
