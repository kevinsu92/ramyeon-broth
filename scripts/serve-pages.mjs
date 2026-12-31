// out/ 을 GitHub Pages 처럼 /ramyeon-broth 아래에 띄운다: npm run build:pages && node scripts/serve-pages.mjs [포트]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const OUT = new URL("../out", import.meta.url).pathname, BASE = "/ramyeon-broth";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".ics": "text/calendar; charset=utf-8", ".woff2": "font/woff2", ".json": "application/json" };
const send = async (res, status, file) => res.writeHead(status, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }).end(await readFile(file));
const kind = async (p) => stat(p).then((s) => (s.isDirectory() ? "dir" : "file"), () => null);

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://localhost");
  if (pathname === BASE) return res.writeHead(301, { location: `${BASE}/${search}` }).end();
  if (!pathname.startsWith(`${BASE}/`)) return res.writeHead(404).end();
  const path = join(OUT, normalize(decodeURIComponent(pathname.slice(BASE.length))));
  if (await kind(path) === "dir") {
    if (!pathname.endsWith("/")) return res.writeHead(301, { location: `${pathname}/${search}` }).end();
    if (await kind(join(path, "index.html")) === "file") return send(res, 200, join(path, "index.html"));
  } else if (await kind(path) === "file") return send(res, 200, path);
  else if (await kind(`${path}.html`) === "file") return send(res, 200, `${path}.html`);
  return send(res, 404, join(OUT, "404.html"));
}).listen(Number(process.argv[2] ?? 3362), () => console.log(`http://localhost:${process.argv[2] ?? 3362}${BASE}/`));
