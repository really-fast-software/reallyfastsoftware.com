/**
 * Edge-cached public binary download Worker backed by Cloudflare R2.
 * Serves immutable release installers (.dmg, .zip, .exe, SHA256SUMS.txt)
 * at https://downloads.reallyfastsoftware.com/<app>/<version>/<file>
 * with HTTP Range/resume, ETag/304, HEAD, and CORS support.
 */

const ALLOWED_EXT = /\.(dmg|zip|tar\.gz|pkg|exe|msi|appimage|deb|txt|json|sh|rb)$/i;

function contentTypeFor(key) {
  if (key.endsWith(".dmg")) return "application/x-apple-diskimage";
  if (key.endsWith(".zip")) return "application/zip";
  if (key.endsWith(".json")) return "application/json; charset=utf-8";
  if (key.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (key.endsWith(".sh")) return "text/x-shellscript; charset=utf-8";
  if (key.endsWith(".rb")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}

function isBinaryDownload(key) {
  return /\.(dmg|zip|tar\.gz|pkg|exe|msi|appimage|deb)$/i.test(key);
}

export default {
  async fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.replace(/^\/+/, ""));

    if (!key) {
      return Response.redirect("https://reallyfastsoftware.com/", 302);
    }
    if (key.includes("..") || !ALLOWED_EXT.test(key)) {
      return new Response("Not Found", { status: 404 });
    }

    if (request.method === "HEAD") {
      const head = await env.DOWNLOADS.head(key);
      if (!head) return new Response("Not Found", { status: 404 });
      const headers = new Headers();
      head.writeHttpMetadata(headers);
      headers.set("Content-Type", headers.get("Content-Type") || contentTypeFor(key));
      headers.set("Content-Length", String(head.size));
      headers.set("ETag", head.httpEtag);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      headers.set("Access-Control-Allow-Origin", "*");
      if (isBinaryDownload(key)) {
        const filename = key.split("/").pop();
        headers.set("Content-Disposition", `attachment; filename="${filename}"`);
      }
      return new Response(null, { status: 200, headers });
    }

    const rangeHeader = request.headers.get("Range");
    const object = await env.DOWNLOADS.get(key, {
      range: request.headers,
      onlyIf: request.headers,
    });

    if (!object) {
      return new Response("Not Found", { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("Content-Type", headers.get("Content-Type") || contentTypeFor(key));
    headers.set("ETag", object.httpEtag);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("Access-Control-Allow-Origin", "*");
    if (isBinaryDownload(key)) {
      const filename = key.split("/").pop();
      headers.set("Content-Disposition", `attachment; filename="${filename}"`);
    }

    if (!("body" in object) || object.body === null) {
      return new Response(null, { status: 304, headers });
    }

    if (rangeHeader && object.range) {
      const offset = object.range.offset ?? 0;
      const length = object.range.length ?? object.size - offset;
      const end = offset + length - 1;
      headers.set("Content-Range", `bytes ${offset}-${end}/${object.size}`);
      headers.set("Content-Length", String(length));
      return new Response(object.body, { status: 206, headers });
    }

    headers.set("Content-Length", String(object.size));
    return new Response(object.body, { status: 200, headers });
  },
};
