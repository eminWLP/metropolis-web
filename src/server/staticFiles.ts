import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2"
};

/** Derleme çıktısını yalnız kök ve açık asset uzantılarından yayınlar. */
export async function serveStaticFile(
  request: IncomingMessage,
  response: ServerResponse,
  staticRoot: string
): Promise<boolean> {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  let pathname: string;
  try { pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname); }
  catch { return false; }

  const segments = pathname === "/" ? ["index.html"] : pathname.split("/").slice(1);
  if (segments.some((segment) => segment === "" || segment === "." || segment === ".." || segment.startsWith("."))) return false;
  const root = resolve(staticRoot);
  const target = resolve(root, ...segments);
  if (!target.startsWith(`${root}${sep}`)) return false;
  const contentType = CONTENT_TYPES[extname(target)];
  if (contentType === undefined) return false;

  try {
    const info = await stat(target);
    if (!info.isFile()) return false;
    response.writeHead(200, {
      "content-type": contentType,
      "content-length": info.size,
      "cache-control": target.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff"
    });
    if (request.method === "HEAD") response.end();
    else response.end(await readFile(target));
    return true;
  } catch { return false; }
}
