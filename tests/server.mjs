import http from "node:http";
import fs from "node:fs";
import path from "node:path";
process.env.SD_MEMORY = process.env.SD_MEMORY || "1"; // local dev/tests default to the in-memory store, never Blob
const { default: handler } = await import("../api/index.js");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain" };
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname.startsWith("/api/")) { req.url = `/api/index?r=${u.pathname.slice(5)}&${u.searchParams}`; return handler(req, res); }
  let p = u.pathname === "/" ? "/index.html" : u.pathname === "/admin" ? "/admin/index.html" : u.pathname;
  let f = path.join(root, p);
  if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; f = path.join(root, "404.html"); }
  res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
}).listen(4180, () => console.log("http://127.0.0.1:4180"));
