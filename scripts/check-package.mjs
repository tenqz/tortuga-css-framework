import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("Run this check using npm run test:package.");
const npm = (cwd, ...args) =>
  execFileSync(process.execPath, [npmCli, ...args], { cwd, encoding: "utf8" });
const cache = join(root, "node_modules", ".cache");
await mkdir(cache, { recursive: true });
const temp = await mkdtemp(join(cache, "tortuga-pack-"));
try {
  const [pack] = JSON.parse(npm(root, "pack", "--json", "--ignore-scripts", "--pack-destination", temp));
  const expected = [
    "CHANGELOG.md", "CONTRIBUTING.md", "LICENSE", "README.md", "dist/tortuga.min.css",
    "docs/reference.md", "package.json", "style.css", "tortuga.css",
  ];
  assert.deepEqual(pack.files.map(file => file.path).sort(), expected);
  const consumer = join(temp, "consumer");
  await mkdir(consumer);
  await writeFile(join(consumer, "package.json"), '{"name":"tortuga-consumer-check","private":true}\n');
  const tarball = "file:../" + pack.filename;
  npm(consumer, "install", "--offline", "--ignore-scripts", "--omit=dev", "--no-audit", "--no-fund", tarball);
  const resolve = createRequire(join(consumer, "package.json")).resolve;
  const entrypoints = {
    "": "tortuga.css",
    "/tortuga.css": "tortuga.css",
    "/min.css": "dist/tortuga.min.css",
    "/legacy.css": "style.css",
    "/style.css": "style.css",
  };
  for (const [subpath, source] of Object.entries(entrypoints)) {
    const installed = await readFile(resolve(pack.name + subpath));
    assert.deepEqual(installed, await readFile(join(root, source)), subpath || "default entry");
  }
  console.log(`${pack.filename}: packaged assets and all CSS entrypoints verified.`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
