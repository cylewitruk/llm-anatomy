# Agent notes

Read [README.md](README.md) for the file map and [MODELS.md](MODELS.md) before changing model facts.

## Build and check

- Python 3.12+, standard library only.
- `python3 src/check_models.py` compares `models.json` with each model's published settings. Expect 0 differences.
- `python3 src/build.py` writes all of `docs/`, including `docs/offline.html`. Never edit `docs/` by hand, but commit it with the source changes.
- The build always gives the same output. Run both commands before you change anything, then use `git diff docs/` to see what your change did.

## Downloaded settings

`configs/` is ignored by git, so a new worktree has none. Copy it from the main checkout instead of downloading every model's settings again. Delete one file to download that model's settings again.

## Finding new models

List a maker's newest Hugging Face repos, for example:

```text
https://huggingface.co/api/models?author=deepseek-ai&sort=createdAt&direction=-1&limit=10
```

Read the model card and `config.json` (or `params.json`). If the model has a part the site doesn't cover yet, follow "A model with a new kind of part" in [MODELS.md](MODELS.md).

## Writing

Site text is for non-experts: short sentences, plain words, every term explained or linked. Match the text around it.
