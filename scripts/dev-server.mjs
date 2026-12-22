/**
 * Serveur local avec la page admin : npm run dev → http://localhost:3001
 * Mot de passe de test ci-dessous, valable uniquement en local.
 * Les plats de test sont enregistrés dans .netlify/blobs-local (ignoré par Git).
 */
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BlobsServer } from "@netlify/blobs/server";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3001;
process.env.ADMIN_PASSWORD ||= "test-local-seulement";

const blobs = new BlobsServer({
  directory: path.join(ROOT, ".netlify", "blobs-local"),
  token: "local",
  logger: () => {},
});
const { port: blobsPort } = await blobs.start();
const edgeURL = `http://localhost:${blobsPort}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(
  JSON.stringify({ edgeURL, uncachedEdgeURL: edgeURL, token: "local", siteID: "local" })
).toString("base64");

const functions = await Promise.all(
  ["session", "plat", "plat-photo"].map((n) => import(`../netlify/functions/${n}.mjs`))
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};

async function handle(req, res) {
  // Adresse réelle utilisée dans le navigateur (localhost ou 127.0.0.1) :
  // sinon la vérification d’origine refuse la connexion.
  const host = /^(localhost|127\.0\.0\.1):\d+$/.test(req.headers.host || "") ? req.headers.host : `localhost:${PORT}`;
  const url = new URL(req.url, `http://${host}`);

  for (const fn of functions) {
    const base = fn.config.path.replace("/:id", "");
    const hasId = fn.config.path !== base;
    const matches = hasId ? url.pathname.startsWith(`${base}/`) : url.pathname === base;
    if (!matches || ![fn.config.method].flat().includes(req.method)) continue;

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
    });
    const id = decodeURIComponent(url.pathname.slice(base.length + 1));
    const response = await fn.default(request, { params: { id } });
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(Buffer.from(await response.arrayBuffer()));
  }

  let file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) throw new Error("hors du site");
  if ((await fs.stat(file)).isDirectory()) file = path.join(file, "index.html");
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) throw new Error("type non servi");
  const data = await fs.readFile(file);
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(data);
}

http
  .createServer((req, res) =>
    handle(req, res).catch((error) => {
      if (req.url.startsWith("/api/")) console.error(error);
      if (!res.headersSent) res.writeHead(404);
      res.end("Introuvable");
    })
  )
  .listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
