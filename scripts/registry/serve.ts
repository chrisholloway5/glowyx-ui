/** A tiny static file server for the registry check and the docs smoke tests. No dependencies. */
import { open, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const TYPES: Record<string, string> = {
  ".json": "application/json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml",
  ".zip": "application/zip",
};

/** Loopback only: the server is for local checks, never for other machines on the network. */
const HOST = "127.0.0.1";

/** The URL path, decoded, with index.html for a folder; `undefined` if it cannot be decoded. */
function urlPathOf(url: string): string | undefined {
  try {
    const path = decodeURIComponent(url.split("?")[0] ?? "/");
    return path.endsWith("/") ? `${path}index.html` : path;
  } catch {
    return undefined;
  }
}

/**
 * Serves the files of a folder. `missing` is a page in it that answers for every address where nothing
 * is, still with status 404, as GitHub Pages does with 404.html. Without one, "Not found" does.
 */
export function serveDir(
  dir: string,
  port: number,
  missing?: string,
): Promise<{ address: string; port: number; close(): Promise<void> }> {
  const root = resolve(dir);
  const server = createServer(async (req, res) => {
    const notFound = async () => {
      // Read each time, so that a new build is seen.
      const page = missing && (await readFile(join(root, missing)).catch(() => undefined));
      if (page) {
        res.writeHead(404, { "content-type": TYPES[".html"] });
        res.end(page);
        return;
      }
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
    };
    const path = urlPathOf(req.url ?? "/");
    if (path === undefined) return notFound();
    const file = resolve(join(root, path));
    // Never outside root, however the path is spelled (.., %2e%2e, %2f).
    if (!file.startsWith(root + sep)) return notFound();
    // One handle for the check and the read, so the file cannot change between them.
    const handle = await open(file, "r").catch(() => undefined);
    if (!handle) return notFound();
    try {
      if (!(await handle.stat()).isFile()) return await notFound();
      const body = await handle.readFile();
      res.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        // GitHub Pages lets every page read what it serves.
        "access-control-allow-origin": "*",
      });
      res.end(body);
    } catch {
      await notFound();
    } finally {
      await handle.close();
    }
  });
  return new Promise((resolveStart, reject) => {
    server.once("error", reject);
    server.listen(port, HOST, () => {
      const bound = server.address();
      resolveStart({
        address: HOST,
        port: typeof bound === "object" && bound ? bound.port : port,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });
}
