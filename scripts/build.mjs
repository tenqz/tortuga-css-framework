import { mkdir, readFile, writeFile } from "node:fs/promises";
import { transform } from "esbuild";

const root = new URL("../", import.meta.url);
const source = await readFile(new URL("tortuga.css", root), "utf8");
const { version } = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
const result = await transform(source, {
  loader: "css",
  minify: true,
  legalComments: "none",
  sourcefile: "tortuga.css",
  target: "esnext",
});
if (result.warnings.length) {
  throw new Error(result.warnings.map(warning => warning.text).join("\n"));
}
const header = `/*! Tortuga CSS v${version} | Oleg Patsay | MIT | https://github.com/tenqz/tortuga-css-framework/blob/v${version}/LICENSE */\n`;
const css = header + result.code.replaceAll("\r\n", "\n");
const output = new URL("dist/tortuga.min.css", root);
if (process.argv.includes("--check")) {
  const committed = await readFile(output, "utf8");
  if (committed.replaceAll("\r\n", "\n") !== css) {
    throw new Error("dist/tortuga.min.css is out of date. Run npm run build.");
  }
} else {
  await mkdir(new URL("dist/", root), { recursive: true });
  await writeFile(output, css);
}
