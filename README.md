# Druginator
We make drugs, i mean the good ones

## Python linting and type checking

The Python API lives in `api/`. Its dev toolchain (`ruff` and `ty`) is declared
in `api/pyproject.toml` under `[dependency-groups] dev` and locked in
`api/uv.lock`. The lowest supported interpreter is Python 3.12, which is what
`api/.python-version` and `requires-python` both specify.

Install the locked dev toolchain from the repository root:

```sh
uv sync --project api --group dev
```

Runtime dependencies remain in `api/requirements.txt` and are unchanged:

```sh
pip install -r api/requirements.txt
```

Lint, format and type-check targets are available from the repository root or
from `api/`:

```sh
make lint       # ruff check .
make format     # ruff format .
make typecheck  # ty check
```

The equivalent commands are `ruff check .`, `ruff format .` and `ty check`,
run from `api/`. CI workflows are unchanged; these commands are documented
here for local use and review.
