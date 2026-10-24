.PHONY: lint format typecheck

lint:
	$(MAKE) -C api lint

format:
	$(MAKE) -C api format

typecheck:
	$(MAKE) -C api typecheck
