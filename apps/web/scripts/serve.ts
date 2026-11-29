import { stat } from "node:fs/promises";
import { resolve, sep } from "node:path";

const associationPaths = new Set([
  "/.well-known/apple-app-site-association",
  "/.well-known/assetlinks.json",
]);

export function createWebHandler(dist: string) {
  const root = resolve(dist);

  return async (request: Request) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }

    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response(null, { status: 400 });
    }
    if (pathname.includes("\0")) return new Response(null, { status: 400 });
    const path = resolve(root, `.${pathname}`);
    if (path !== root && !path.startsWith(root + sep)) {
      return new Response(null, { status: 404 });
    }

    const respondWith = async (filePath: string, json = false) => {
      try {
        if (!(await stat(filePath)).isFile()) {
          return new Response(null, { status: 404 });
        }
      } catch (error) {
        if (
          error instanceof Error &&
          "code" in error &&
          (error.code === "ENOENT" || error.code === "ENOTDIR")
        ) {
          return new Response(null, { status: 404 });
        }
        throw error;
      }
      const file = Bun.file(filePath);
      return new Response(request.method === "HEAD" ? null : file, {
        headers: { "Content-Type": json ? "application/json" : file.type },
      });
    };

    if (associationPaths.has(pathname)) return respondWith(path, true);
    if (pathname.startsWith("/.well-known/") || pathname === "/.well-known") {
      return new Response(null, { status: 404 });
    }
    const asset = await respondWith(path);
    if (asset.ok) return asset;
    if (pathname.startsWith("/assets/"))
      return new Response(null, { status: 404 });

    return respondWith(resolve(root, "index.html"));
  };
}

if (import.meta.main) {
  Bun.serve({
    hostname: "0.0.0.0",
    port: Number(process.env["PORT"] ?? 3000),
    fetch: createWebHandler(resolve(import.meta.dir, "../dist")),
  });
}
