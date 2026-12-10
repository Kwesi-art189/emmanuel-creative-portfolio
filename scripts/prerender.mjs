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
  loader: { ".css": "empty" },
  tsconfig: path.join(root, "tsconfig.json"),
});
const { render } = await import(pathToFileURL(output).href);
const filename = path.join(root, "dist/public/index.html");
const html = await readFile(filename, "utf8");
if (!html.includes('<div id="root"></div>')) {
  throw new Error("Cannot locate portfolio mount point");
}
await writeFile(
  filename,
  html.replace('<div id="root"></div>', `<div id="root">${render()}</div>`)
);
console.log("Prerendered portfolio content into published HTML.");

const businessTemplate = await readFile(
  path.join(root, "client/business.html"),
  "utf8"
);
const businessHead = businessTemplate.match(/<head>([\s\S]*?)<\/head>/)?.[1];
if (!businessHead) throw new Error("Cannot locate business metadata");
const compiledAssets =
  html.match(
    /<(?:script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script|link\b[^>]*href="\/assets\/[^>]*?)>/g
  ) || [];
const businessHtml = html
  .replace(
    /<head>[\s\S]*?<\/head>/,
    `<head>${businessHead}\n${compiledAssets.join("\n")}\n</head>`
  )
  .replace(
    '<div id="root"></div>',
    `<div id="root">${render("/29-eleven")}</div>`
  );
const businessDirectory = path.join(root, "dist/public/29-eleven");
await mkdir(businessDirectory, { recursive: true });
await writeFile(path.join(businessDirectory, "index.html"), businessHtml);
console.log(
  "Prerendered 29 Eleven business content and separate metadata at /29-eleven/."
);
