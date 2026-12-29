# reallyfastsoftware.com

Official website for **Really Fast Software** — showcasing **ReallyFastPDF**, **Really Fast Layout**, and the shared **Craft Design System**.

## Shared Tokens

`tokens.css` is generated from `reallyfast-design/tokens/tokens.json` (the same source that compiles into Pure-Blood `rf_design`).

```sh
make sync-tokens   # Pull latest tokens.css from ../reallyfast-design
make check         # Verify zero drift against ../reallyfast-design/web/tokens.css
make serve         # Preview locally at http://localhost:8788
```

## Deploying to Cloudflare Pages / Workers

Static assets (`index.html`, `styles.css`, `tokens.css`, `assets/`) deploy directly to Cloudflare Pages or Workers Assets bound to `reallyfastsoftware.com`.
