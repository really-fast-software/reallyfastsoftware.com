(function () {
  "use strict";

  const root = document.documentElement;
  const VALID_THEMES = ["dark", "light", "sepia", "night"];
  const THEME_KEY = "rfs-theme";
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn && conn.saveData);

  function updateTokenReadouts() {
    const cs = getComputedStyle(root);
    document.querySelectorAll("[data-token-hex]").forEach((el) => {
      const name = el.getAttribute("data-token-hex");
      const val = cs.getPropertyValue(name).trim();
      if (val) el.textContent = val;
    });
  }

  function applyTheme(mode, persist) {
    const next = VALID_THEMES.includes(mode) ? mode : "dark";
    root.setAttribute("data-theme", next);
    if (persist !== false) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (_) {}
    }
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        btn.getAttribute("data-set-theme") === next ? "true" : "false"
      );
    });
    updateTokenReadouts();
  }

  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.getAttribute("data-set-theme"), true);
    });
  });

  applyTheme(root.getAttribute("data-theme") || "dark", false);

  // Mobile navigation sheet
  const menuBtn = document.querySelector("[data-menu-toggle]");
  const menuPanel = document.getElementById("mobile-menu");
  if (menuBtn && menuPanel) {
    const setMenu = (open) => {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuPanel.hidden = !open;
    };
    menuBtn.addEventListener("click", () => {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    menuPanel.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menuPanel.hidden) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760 && !menuPanel.hidden) setMenu(false);
    });
  }

  // Fallback internal-link prefetch on hover/focus for browsers without Speculation Rules
  const supportsSpecRules =
    HTMLScriptElement &&
    HTMLScriptElement.supports &&
    HTMLScriptElement.supports("speculationrules");
  if (!supportsSpecRules && !saveData) {
    const prefetchedDocs = new Set();
    document.querySelectorAll('a[href^="/"]').forEach((link) => {
      const href = link.getAttribute("href");
      if (!href || href.startsWith("//") || href.endsWith(".txt") || href.endsWith(".json") || href.endsWith(".sh")) return;
      const clean = href.split("#")[0];
      if (!clean || clean === location.pathname) return;
      const warmDoc = () => {
        if (prefetchedDocs.has(clean)) return;
        prefetchedDocs.add(clean);
        const l = document.createElement("link");
        l.rel = "prefetch";
        l.as = "document";
        l.href = clean;
        document.head.appendChild(l);
      };
      link.addEventListener("pointerenter", warmDoc, { once: true, passive: true });
      link.addEventListener("focus", warmDoc, { once: true });
    });
  }

  // Detect best supported raster format for hover-warming tabs
  const preferMobile = window.innerWidth <= 760 && (window.devicePixelRatio || 1) <= 2.5;
  function pickTabSrc(tab, useAvif) {
    const avif = tab.getAttribute(preferMobile ? "data-avif-800" : "data-avif") || tab.getAttribute("data-avif");
    const webp = tab.getAttribute(preferMobile ? "data-webp-800" : "data-webp") || tab.getAttribute("data-webp");
    if (useAvif && avif) return avif;
    return webp || tab.getAttribute("data-shot") || "";
  }

  let canAvif = true;
  const warmed = new Set();
  function warmTab(tab) {
    if (saveData) return;
    const url = pickTabSrc(tab, canAvif);
    if (!url || warmed.has(url)) return;
    warmed.add(url);
    const img = new Image();
    img.src = url;
    if (img.decode) {
      img.decode().catch(() => {
        // Fallback once if AVIF decode fails in an older browser
        if (canAvif && url.includes(".avif")) {
          canAvif = false;
          const fb = pickTabSrc(tab, false);
          if (fb && !warmed.has(fb)) {
            warmed.add(fb);
            const i2 = new Image();
            i2.src = fb;
            if (i2.decode) i2.decode().catch(() => {});
          }
        }
      });
    }
  }

  // Accessible tablist screenshot switchers (AVIF/WebP responsive + decode-ready swap)
  let swapToken = 0;
  function applyTabShot(tablist, tab) {
    const targetId = tablist.getAttribute("data-target-img");
    const capId = tablist.getAttribute("data-target-cap");
    const frameId = tablist.getAttribute("data-target-frame");
    const indexId = tablist.getAttribute("data-target-index");
    const img = targetId ? document.getElementById(targetId) : null;
    const cap = capId ? document.getElementById(capId) : null;
    const frame = frameId ? document.getElementById(frameId) : null;
    const indexEl = indexId ? document.getElementById(indexId) : null;

    const allTabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    allTabs.forEach((t, i) => {
      const active = t === tab;
      t.setAttribute("aria-selected", active ? "true" : "false");
      t.tabIndex = active ? 0 : -1;
      if (active && indexEl) {
        const cur = String(i + 1).padStart(2, "0");
        const tot = String(allTabs.length).padStart(2, "0");
        indexEl.textContent = `${cur} / ${tot}`;
      }
    });

    const avif = tab.getAttribute("data-avif");
    const avif800 = tab.getAttribute("data-avif-800");
    const webp = tab.getAttribute("data-webp");
    const webp800 = tab.getAttribute("data-webp-800");
    const fallback = tab.getAttribute("data-shot");
    const alt = tab.getAttribute("data-alt") || "";
    const caption = tab.getAttribute("data-cap") || "";
    const tone = tab.getAttribute("data-tone") || "dark";
    const label = tab.getAttribute("data-label") || tab.textContent.trim();

    if (cap) cap.textContent = caption;
    if (frame) frame.setAttribute("data-shot-tone", tone);
    if (!img) return;

    const token = ++swapToken;
    const commit = () => {
      if (token !== swapToken) return;
      const picture = img.closest("picture");
      if (picture) {
        const avifSrc = picture.querySelector("source[type='image/avif']");
        if (avifSrc && avif) {
          avifSrc.setAttribute("srcset", avif800 ? `${avif800} 800w, ${avif} 1440w` : avif);
        }
        const webpSrc = picture.querySelector("source[type='image/webp']");
        if (webpSrc && webp) {
          webpSrc.setAttribute("srcset", webp800 ? `${webp800} 800w, ${webp} 1440w` : webp);
        }
      }
      if (fallback) img.setAttribute("src", fallback);
      img.setAttribute("alt", alt);
      img.setAttribute("data-lightbox-label", label);
      img.setAttribute("data-lightbox-cap", caption);
    };

    // Pre-decode target image when possible so the swap is atomic and flicker-free
    const probeUrl = pickTabSrc(tab, canAvif);
    if (probeUrl && warmed.has(probeUrl)) {
      commit();
    } else if (probeUrl) {
      const probe = new Image();
      probe.src = probeUrl;
      if (probe.decode) {
        probe.decode().then(() => {
          warmed.add(probeUrl);
          commit();
        }).catch(commit);
      } else {
        commit();
      }
    } else {
      commit();
    }
  }

  document.querySelectorAll("[data-shot-tablist]").forEach((tablist) => {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    tabs.forEach((tab, idx) => {
      const isSelected = tab.getAttribute("aria-selected") === "true";
      tab.tabIndex = isSelected ? 0 : -1;

      tab.addEventListener("pointerenter", () => warmTab(tab), { passive: true });
      tab.addEventListener("focus", () => warmTab(tab));
      tab.addEventListener("click", () => applyTabShot(tablist, tab));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        else return;
        e.preventDefault();
        tabs[nextIdx].focus();
        applyTabShot(tablist, tabs[nextIdx]);
      });
    });
  });

  // High-resolution screenshot lightbox (loupe)
  const lightbox = document.getElementById("rfs-lightbox");
  if (lightbox) {
    const lbImg = lightbox.querySelector(".lb-img");
    const lbTitle = lightbox.querySelector(".lb-title");
    const lbCap = lightbox.querySelector(".lb-cap");
    const lbClose = lightbox.querySelector("[data-lb-close]");
    let lastTrigger = null;

    function openLightbox(trigger) {
      const frame = trigger.closest(".shot-frame") || trigger.closest("[data-shot-stage]");
      const img = frame ? frame.querySelector("img") : null;
      if (!img || !lbImg) return;
      lastTrigger = trigger;
      lbImg.src = img.currentSrc || img.getAttribute("src");
      lbImg.alt = img.getAttribute("alt") || "";
      if (lbTitle) lbTitle.textContent = img.getAttribute("data-lightbox-label") || "Specimen View";
      if (lbCap) lbCap.textContent = img.getAttribute("data-lightbox-cap") || img.getAttribute("alt") || "";
      lightbox.hidden = false;
      document.body.classList.add("lb-open");
      if (lbClose) lbClose.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      document.body.classList.remove("lb-open");
      if (lbImg) lbImg.removeAttribute("src");
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    }

    document.querySelectorAll("[data-lb-open]").forEach((btn) => {
      btn.addEventListener("click", () => openLightbox(btn));
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
    });
  }

  // Copy-to-clipboard with fallback and aria-live status
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy");
      const rawText = btn.getAttribute("data-copy-text");
      const el = targetId ? document.getElementById(targetId) : null;
      const text = rawText || (el ? el.textContent.trim() : "");
      if (!text) return;

      let ok = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          ok = true;
        } catch (_) {
          ok = fallbackCopy(text);
        }
      } else {
        ok = fallbackCopy(text);
      }

      const prev = btn.getAttribute("data-copy-label") || btn.textContent;
      btn.setAttribute("data-copy-label", prev);
      btn.textContent = ok ? "Copied" : "Copy failed";
      const liveId = btn.getAttribute("data-copy-status");
      const liveEl = liveId ? document.getElementById(liveId) : null;
      const origStatus = liveEl ? (liveEl.getAttribute("data-default-status") || liveEl.textContent) : "";
      if (liveEl) {
        liveEl.setAttribute("data-default-status", origStatus);
        liveEl.textContent = ok ? "Copied to clipboard." : "Copy failed — select manually.";
        liveEl.classList.toggle("is-copied", ok);
      }

      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.textContent = prev;
        if (liveEl) {
          liveEl.textContent = origStatus;
          liveEl.classList.remove("is-copied");
        }
      }, 1800);
    });
  });

  // Benchmark bar progressive reveal (always ends visible; instant under reduced motion)
  const barTracks = document.querySelectorAll(".bench-track");
  if (!reducedMotionQuery.matches && "IntersectionObserver" in window && barTracks.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    barTracks.forEach((track) => {
      const rect = track.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        track.classList.add("is-in");
      } else {
        track.classList.add("will-animate");
        io.observe(track);
      }
    });
  }
})();
