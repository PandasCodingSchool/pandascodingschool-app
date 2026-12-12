.PHONY: install run test dry validate

install:
	python -m venv .venv
	. .venv/bin/activate && pip install -e ".[dev]"

run:
	python -m ainews run

dry:
	python -m ainews run --dry-run

test:
	python -m pytest --cov=ainews --cov-report=term

validate:
	python -m ainews validate output/$$(date +%Y-%m-%d)
