# Model facts

Every model fact on the site comes from [models.json](models.json).

## Add a model

1. Copy a similar model in `models.json` and change its values. Keep each family's models newest first. Name `config` after the model, with spaces as `_`: `configs/Llama_3.1_8B.json`.
2. Run `python3 src/check_models.py`. It downloads the model's published settings and compares them.
3. Run `python3 src/build.py`.
4. Update the [text that doesn't update itself](#text-to-update-by-hand).

The tables, design choices and simulator pick it up. Page counts and the date on the sources page come from `models.json`.

## A model with a new kind of part

If the model's settings use a part the site doesn't have yet, also change these:

- `src/check_models.py` → `from_config`: read the new settings. It reads `config.json`, or the `text_config` inside it. Without a `config.json`, it reads Mistral's `params.json`, but converts only Mistral 5's kind (`mistral_hybrid`).
- `src/models.py`: the letters for each kind of layer (`ATTENTION`, `FFN`, `POSITION`), `LOOKS` and `WORDS`, `sim()` for the simulator settings, `choices()` for the design choices, and the table labels.
- `src/sim.js`: how the simulator draws and explains it.
- `src/guide_data.py` → `CHOICES`, and `src/choice_pages.py` → `STATUS`, `WHICH` and `PAGE_SRC`: the design choice and its sources. Shared sources are listed in `src/adapt_data.py`, with their titles in `src/paper_titles.py`.
- `src/glossary.py` and `src/terms.py`: new terms.
- The allowed words below.

Check what new settings mean against the maker's published model code. Don't guess from the names.

## Text to update by hand

- `README.md`: the number of models and families.
- `models.json` → `families`: each family's `about` and `points`, which say what's new.
- `src/build.py` → `PREF`: the example models for some design choices.
- `src/build.py` → the sources page: which models had gaps filled from their published code.
- `src/guide_data.py` and `src/choice_pages.py`: models named as examples, such as DeepSeek-V4.

## Fields

Leave out a field that doesn't apply. `contextWindow` and `bits` are always there, and are `null` when not listed.

| Field | Meaning |
| ---- | ---- |
| `checked` | The date the settings were read |
| `families` | Each family's id, name, description and bullet points |
| `name`, `family`, `huggingFace`, `config` | What it is, and where its settings come from |
| `contextWindow` | Token limit in the settings |
| `vocabulary`, `hiddenSize` | Known tokens, and numbers per token |
| `residualStreams` | 1, or more for hyper-connections |
| `residualKind`, `residualBlock` | How the residual works, if not the usual way: `gated` (gates that depend on the token) or `wide` (fixed weights, and each stream fades a little) for several streams, or `attention` (attention residuals: the total is saved every `residualBlock` layers, and each layer reads a learned mix) |
| `heads` | `count`, `kvHeads` and `size` |
| `kvCache` | `mla` (numbers in the `latent` and at `full` size), `indexKey`, `state`, `conv` (the last kernel − 1 inputs a recurrent layer keeps for its short convolution), `shortConv` (the same for a short-convolution layer), `oneVector` if one stored vector is both key and value (DeepSeek-V4.x), and `sizeKnown: false` if the memory can't be worked out |
| `attention` | `window`, `chunk`, `topK`, `linearHeads`, `linearName`, `csaRatio` (tokens per CSA entry, if not 4), `sparseWindow` if sparse layers also see the window, `candidates` (`layer`, `blocks`, `blockSize`) for two-step picking, `pickBlock` if sparse layers pick whole blocks of that many tokens (unlike `indexBlock`, the index keys aren't compressed), and `localBlocks`, the newest blocks always read, `kvConv` if keys and values pass through a short convolution of that many tokens, and `relExtent`, how far back a relative position bias reaches |
| `ffn` | `denseSize`, and `moe`: `experts`, `perToken`, `size`, `sharedExpert`, `groups`, `groupsKept`, `latentSize`, `sharedCount` if there's more than one shared expert, and `shortcut` if the experts read the layer's input |
| `mtp` | `status`, `layers`, `depth` if the layers draft more tokens than there are layers, `kind: "block"` if they draft a block in one pass, `file` if the drafter's config is in its own folder of the repo, and `repo` if it's an optional drafter in another repo |
| `bits` | `main`, and `experts` if the picked experts differ |
| `ngram`, `ngramLayers` | Words per phrase in its lookup table, and the layers that use it if listed |
| `oneJobPerLayer` | Each layer has either attention (or state space) or an FFN |
| `loop` | `first`, `last` and `passes`: layers that run more than once for each token |
| `showLayers` | Show its layers on the family page |
| `layers` | Layers in order, with `count`. Use `repeat` and `of` for a pattern. Leave out `ffn` for a layer with none. `sharedIndex` marks sparse layers that reuse an earlier layer's picks, `sharedKV` layers that reuse an earlier layer's long cache, and `kvFrom` (a layer number) if that layer isn't the nearest one before |

Allowed words:

| Field | Words |
| ---- | ---- |
| `layers` → `attention` | `full`, `sliding window`, `chunked`, `sparse`, `linear`, `CSA`, `HCA`, `state space`, `short convolution` |
| `layers` → `position` | `RoPE`, `scaled RoPE`, `NoPE`, `relative bias` |
| `layers` → `ffn` | `dense`, `MoE`, `MoE, hash routing` |
| `moe` → `sharedExpert` | `yes`, `dense FFN`, `none`, `not listed` |
| `mtp` → `status` | `built in`, `none`, `not listed`, `not checked` |

`check_models.py` can't check `position`, `bits`, `sharedExpert` or `mtp` (except a DSpark or DFlash block drafter). Check those against the model's published code or page.
