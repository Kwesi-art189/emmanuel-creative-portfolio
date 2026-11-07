import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = process.cwd();
const cache = path.join(root, "node_modules/.cache/portfolio");
await mkdir(cache, { recursive: true });
const output = path.join(cache, "entry-server.mjs");
await build({
  entryPoints: [path.join(root, "client/src/entry-server.tsx")],
  outfile: output,
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
});
const { render } = await import(pathToFileURL(output).href);
const filename = path.join(root, "dist/public/index.html");
const html = await readFile(filename, "utf8");
if (!html.includes('<div id="root"></div>'))
  throw new Error("Cannot locate portfolio mount point");
await writeFile(
  filename,
  html.replace('<div id="root"></div>', `<div id="root">${render()}</div>`)
);
console.log("Prerendered portfolio content into published HTML.");
