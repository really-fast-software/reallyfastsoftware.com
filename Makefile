.PHONY: sync-tokens check stage serve deploy

DESIGN_TOKENS := ../reallyfast-design/web/tokens.css

sync-tokens:
	cp $(DESIGN_TOKENS) tokens.css

check:
	diff -u $(DESIGN_TOKENS) tokens.css
	@echo "ok: tokens.css matches reallyfast-design/web/tokens.css byte-for-byte"

stage:
	rm -rf public && mkdir -p public/how-it-works public/layout
	cp index.html styles.css tokens.css site.js llms.txt llms-full.txt robots.txt sitemap.xml _headers public/
	cp how-it-works/index.html public/how-it-works/
	cp layout/index.html layout/latest.json layout/install.sh public/layout/
	cp -R assets public/assets

serve:
	python3 -m http.server 8788

deploy: check stage
	wrangler deploy
