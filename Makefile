.PHONY: sync-tokens check serve

DESIGN_TOKENS := ../reallyfast-design/web/tokens.css

sync-tokens:
	cp $(DESIGN_TOKENS) tokens.css

check:
	diff -u $(DESIGN_TOKENS) tokens.css
	@echo "ok: tokens.css matches reallyfast-design/web/tokens.css byte-for-byte"

serve:
	python3 -m http.server 8788
