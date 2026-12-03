# Model facts

Every model fact on the site comes from [models.json](models.json).

## Add a model

1. Copy a similar model in `models.json` and change its values.
2. Run `python3 src/check_models.py`. It downloads the model's published settings and compares them.
3. Run `python3 src/build.py`.

The tables, design choices and simulator pick it up. A model with a brand new kind of part also needs a picture and text.

## Fields

Leave out a field that doesn't apply. `contextWindow` and `bits` are always there, and are `null` when not listed.

| Field | Meaning |
| ---- | ---- |
| `checked` | The date the settings were read |
| `families` | Each family's id, name, description and bullet points |
| `name`, `family`, `huggingFace`, `config` | What it is, and where its settings come from |
| `contextWindow` | Token limit in the settings |
| `vocabulary`, `hiddenSize` | Known tokens, and numbers per token |
| `residualStreams` | 1, or 4 for hyper-connections |
| `heads` | `count`, `kvHeads` and `size` |
| `kvCache` | `mla` (numbers in the `latent` and at `full` size), `indexKey`, `state`, and `sizeKnown: false` if the memory can't be worked out |
| `attention` | `window`, `chunk`, `topK`, `linearHeads`, `linearName` |
| `ffn` | `denseSize`, and `moe`: `experts`, `perToken`, `size`, `sharedExpert`, `groups`, `groupsKept`, `latentSize` |
| `mtp` | `status` and `layers` |
| `bits` | `main`, and `experts` if those differ |
| `ngram` | Words per phrase in its lookup table |
| `oneJobPerLayer` | Each layer has either attention (or state space) or an FFN |
| `showLayers` | Show its layers on the family page |
| `layers` | Layers in order, with `count`. Use `repeat` and `of` for a pattern. `sharedIndex` marks sparse layers that reuse an earlier layer's picks |

Allowed words:

| Field | Words |
| ---- | ---- |
| `layers` → `attention` | `full`, `sliding window`, `chunked`, `sparse`, `linear`, `CSA`, `HCA`, `state space` |
| `layers` → `position` | `RoPE`, `scaled RoPE`, `NoPE` |
| `layers` → `ffn` | `dense`, `MoE`, `MoE, hash routing` |
| `moe` → `sharedExpert` | `yes`, `dense FFN`, `none`, `not listed` |
| `mtp` → `status` | `built in`, `none`, `not listed`, `not checked` |

`check_models.py` can't check `position`, `bits`, `sharedExpert` or `mtp`. Check those against the model's published code or page.
