.PHONY: sync-tokens check stage serve deploy

DESIGN_TOKENS := ../reallyfast-design/web/tokens.css

sync-tokens:
	cp $(DESIGN_TOKENS) tokens.css

check:
	diff -u $(DESIGN_TOKENS) tokens.css
	@echo "ok: tokens.css matches reallyfast-design/web/tokens.css byte-for-byte"

stage:
	python3 scripts/build.py

serve:
	python3 -m http.server 8788 --directory public

deploy: check stage
	wrangler deploy
