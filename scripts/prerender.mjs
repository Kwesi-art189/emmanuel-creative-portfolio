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
const { render, applyPageMetadata } = await import(pathToFileURL(output).href);
const publicDir = path.join(root, "dist/public");
const template = await readFile(path.join(publicDir, "index.html"), "utf8");
if (!template.includes('<div id="root"></div>')) {
  throw new Error("Cannot locate portfolio mount point");
}
for (const route of ["/", "/transcribe"]) {
  const directory =
    route === "/" ? publicDir : path.join(publicDir, route.slice(1));
  await mkdir(directory, { recursive: true });
  const html = applyPageMetadata(template, route).replace(
    '<div id="root"></div>',
    `<div id="root">${render(route)}</div>`
  );
  await writeFile(path.join(directory, "index.html"), html);
  console.log(`Prerendered ${route} into published HTML.`);
}
