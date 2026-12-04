# LLM Anatomy

An interactive, plain-language guide to how large language models are built. Explore attention, KV caches, mixture of experts, speculative decoding and more with hands-on visuals, compare 35 open models, and step through each one in a simulator.

**Site:** <https://cylewitruk.github.io/llm-anatomy/>

## What's inside

- **The basics:** how text becomes tokens and numbers, and back again, with a working tokenizer to try. Also what a model really reads in a chat, and how caching and compaction work.
- **Inside the model:** how each part of a model works, with pictures you can play with.
- **Training:** how a model learns, what it learns from, how training is spread over many chips, and how it becomes a helpful assistant.
- **Smaller and faster:** fewer bits per number, guessing ahead, removing parts, and how a big model can teach a small one.
- **Changing a model:** how to make a model better at one subject, how to blend several models into one, how one habit can be taken out of a model, and how to test the result.
- **Model simulator:** follow a sentence through a model, step by step.
- **Model families:** 35 models in 11 families, and what makes them different.
- **Glossary:** common terms in plain words.

Model facts come from published settings. The simulator's words, scores and expert picks are made up to show how things work, and the site says so.

## Build it

The finished site is in `docs/`. To read it offline, open `docs/offline.html`, which holds everything in one file.

To rebuild it you need Python 3.12 or newer, and nothing else.

```bash
python3 src/build.py
```

After changing model facts, check them against each model's published settings. The first run downloads those settings from Hugging Face into `configs/`, which isn't part of this repository.

```bash
python3 src/check_models.py
```

## Files

| File | What it holds |
| ---- | ---- |
| `docs/` | The finished site, which GitHub Pages serves. Built by `src/build.py`, so don't edit it by hand |
| `models.json` | Every model fact. See [MODELS.md](MODELS.md) |
| `src/guide_data.py` | The design choices and the list of articles |
| `src/choice_pages.py` | Text for the design choice pages |
| `src/text_page.py`, `src/flow.js`, `src/flow.css` | The page about text going in and out |
| `src/tokenizer.py`, `src/tokenizer_samples.txt` | Trains the small tokenizer on that page |
| `src/glossary.py` | Glossary terms |
| `src/terms.py` | Links terms to the page that explains them, or shows their glossary entry as a tip |
| `src/choices.js`, `src/choices.css` | Pictures on the design choice pages |
| `src/adapt_data.py`, `src/adapt.js` | Text and pictures for the pages about training, shrinking and changing a model |
| `src/sim.js`, `src/sim.css` | The simulator |
| `src/models.py` | Turns `models.json` into tables, choices and simulator settings |
| `src/check_models.py` | Compares `models.json` with the published settings |
| `src/site.js` | Menu, search and links between pages |
| `src/static/` | Icons and the link preview picture |
| `src/build.py` | Builds the content of every page |
| `src/site_pages.py` | Writes the pages, with their addresses, titles, descriptions and site map |

## License

- **Code:** [MIT](LICENSE).
- **Text and pictures:** [CC BY 4.0](LICENSE-CONTENT). Please credit "LLM Anatomy" with a link to this repository.

Model and company names belong to their owners. This project isn't connected to them or approved by them.
