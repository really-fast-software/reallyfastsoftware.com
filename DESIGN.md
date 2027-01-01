# Really Fast Software — Website Design Spec (`DESIGN.md`)

**Direction:** Prepress Light Table / Calibrated Proofing Bench
**Foundation:** Shared Craft v1.0.0 Design System (`tokens.css`, byte-for-byte synced from `../reallyfast-design/web/tokens.css`)
**Target:** `reallyfastsoftware.com` (`/`, `/how-it-works/`, `/layout/`)

## 1. Visual Principles
1. **Hairline structure over floating card boxes.** Primary page sections, proof ledgers, and capability lists organize on 1px opaque `--rf-hairline` rules with subtle prepress `+` registration ticks at major stage intersections — not nested rounded SaaS cards.
2. **Speed is the aesthetic.** Zero frameworks, zero external webfonts, zero WebGL, zero blur/vibrancy filters, zero decorative gradients. First paint is instantaneous (`< 5 KB` JS, system SF Pro + SF Mono / fallback stacks, Squoosh-calibrated WebP screenshots with PNG/JPG fallback for OG crawlers).
3. **The software is the hero.** Screenshots render in `0px`-radius (`--rf-radius-paper`) framed proofing stages with generous width so real typography, NASA Enceladus search hits, and 239.6% TAC ink maps read clearly at a glance. On light/sepia booths, dark app captures sit inside a deliberate darkroom mount bezel rather than pasting raw black boxes onto paper.
4. **Calibrated 4-mode lighting booth.** `Darkroom` (`dark`), `Light Booth` (`light`), `Sepia` (`sepia`), and `Night` (`night`) work identically across all three pages with zero dark-to-light FOUC (synchronous `<head>` theme init) and persistent `localStorage("rfs-theme")`.
5. **Strict accent discipline.** Neutral selection pills (`--rf-sel-bg` + `--rf-sel-border`) handle chrome and active tabs. Registered product accents appear only on primary CTAs, brand marks, active focus rings, benchmark bars, and chapter rules:
   - ReallyFastPDF: Signal Orange (`--rf-pdf-accent*`)
   - Really Fast Layout: Studio Cobalt (`--rf-layout-accent*`)
   - Suite chrome: Monochrome (`--rf-accent*`)

## 2. Typography & Scale
- **Display / UI:** `--rf-font-sans` (`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif`)
  - Hero H1: `clamp(2.85rem, 7.6vw, 6.6rem)`, weight `760`, tracking `-0.048em`, line-height `0.94`, `text-wrap: balance`
  - Chapter H2: `clamp(1.85rem, 3.6vw, 3.0rem)`, weight `720`, tracking `-0.036em`, line-height `1.04`
  - Body lead: `clamp(1.02rem, 1.35vw, 1.18rem)`, line-height `1.52`, max measure `58ch`
- **Technical / Numeric:** `--rf-font-mono` with `font-variant-numeric: tabular-nums` on every benchmark, version, checksum, index number, and token hex readout.

## 3. Motion & Reduced-Motion Contract
- Use Craft's timing tokens (`--rf-motion-hover: 120ms`, `--rf-motion-scroll: 150ms`) with crisp deceleration (`cubic-bezier(0.22, 1, 0.36, 1)`).
- Mode switches are instant (`0ms` — matching Craft's `motion.jump`).
- Subtle one-shot scroll reveal on benchmark bars and sections; **no looping glows, spinning beams, or scroll-jacking**.
- Under `@media (prefers-reduced-motion: reduce)`, all transitions, reveals, and animations snap immediately to final state (`0ms` / `opacity: 1` / `transform: none`).

## 4. Accessibility & Responsive Contract
- Skip navigation link, semantic `<header>`, `<nav>`, `<main>`, `<footer>`, strict heading order (`h1` → `h2` → `h3`).
- Explicit `:focus-visible` rings using registered accents on every interactive control.
- `role="tablist"` switchers support `ArrowLeft`, `ArrowRight`, `Home`, and `End` keys.
- Clipboard buttons use `aria-live="polite"` status text + fallback selection copy.
- Mobile (`390×844`): accessible menu sheet (never hiding nav links with no fallback), 2×2 proof ledger, zero horizontal overflow.

## 5. Anti-Slop Checklist
- No purple/indigo gradients or glowing blobs
- No repeating rounded card soup inside cards
- No fake testimonials, fabricated user counts, or inconsistent page-count claims
- Only verified facts from sibling repos (`boltpdf/README.md`, `reallyfastlayout/VERSION`, `layout/latest.json`, `reallyfastgis/README.md`, `reallyfastsearch`, `reallyfast-feedback`)
