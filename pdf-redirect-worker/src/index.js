const TARGET_BASE = "https://reallyfastsoftware.com/pdf";
const RAW_FEEDS = "https://raw.githubusercontent.com/seconds-0/reallyfastpdf-releases/main";

const FEED_FILES = new Set([
  "/latest.json",
  "/mac-v2-latest.json",
  "/win-latest.json",
  "/android-latest.json",
]);

export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);

    if (FEED_FILES.has(pathname)) {
      return Response.redirect(`${RAW_FEEDS}${pathname}`, 301);
    }
    if (pathname === "/install.sh") {
      return Response.redirect(`${TARGET_BASE}/install.sh`, 301);
    }
    if (pathname === "/privacy.html" || pathname === "/privacy" || pathname === "/privacy/") {
      return Response.redirect(`${TARGET_BASE}/privacy/${search}`, 301);
    }
    if (pathname === "/support.html" || pathname === "/support" || pathname === "/support/") {
      return Response.redirect(`${TARGET_BASE}/support/${search}`, 301);
    }

    return Response.redirect(`${TARGET_BASE}/${search}`, 301);
  },
};
