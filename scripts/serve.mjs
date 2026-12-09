// Tiny static server for local preview: `npm run dev`, then open http://localhost:4321
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".xml": "application/rss+xml",
};
const port = process.env.PORT || 4321;

http
  .createServer((req, res) => {
    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400, { "content-type": "text/plain" });
      return res.end("Bad request");
    }
    if (urlPath.includes("\0")) {
      res.writeHead(400, { "content-type": "text/plain" });
      return res.end("Bad request");
    }
    // Only serve regular files inside dist/ (not dist itself or dist-* siblings); otherwise SPA fallback.
    let file = path.resolve(dist, "." + urlPath);
    const inside = file.startsWith(dist + path.sep);
    if (!inside || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) file = path.join(dist, "index.html");
    fs.createReadStream(file)
      .on("open", () => res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" }))
      .on("error", () => {
        if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain" });
        res.end("Server error");
      })
      .pipe(res);
  })
  .listen(port, () => console.log(`Serving dist/ at http://localhost:${port}`));
