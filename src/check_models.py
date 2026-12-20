"""Compares models.json with each model's published settings. Run it after editing models.json.

The settings are downloaded from Hugging Face into configs/ the first time. Delete a file there to download it again.
"""
import json
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from models import RAW, ROOT, SPEC


def download(repo, name):
    url = f"https://huggingface.co/{repo}/raw/main/{name}"
    with urlopen(Request(url, headers={"User-Agent": "llm-anatomy"}), timeout=60) as r:
        return r.read()


def config(m):
    """The model's published config.json, or Mistral's params.json if there is none, downloaded if it isn't in configs/ yet."""
    path = ROOT / m["config"]
    if not path.exists():
        path.parent.mkdir(exist_ok=True)
        try:
            body = download(m["huggingFace"], "config.json")
        except HTTPError as e:
            if e.code != 404: raise
            body = download(m["huggingFace"], "params.json")
        path.write_bytes(body)
    return json.loads(path.read_text())


def draft_config(m):
    """The config of a drafter (mtp.file), in its own folder of the model's repo or in another repo (mtp.repo), or None."""
    name = m["mtp"].get("file")
    if not name: return None
    path = ROOT / m["config"].replace(".json", ".draft.json")
    if not path.exists(): path.write_bytes(download(m["mtp"].get("repo", m["huggingFace"]), name))
    return json.loads(path.read_text())


def mistral_hybrid(p):
    """Mistral 5's params.json in Hugging Face's names, as Mistral's vLLM code reads it (`_remap_mistral_large5_args`).

    Its `hybrid_layer_pattern` has one letter per sublayer. A block is a mixer (`M` Gated DeltaProduct, `*` attention)
    and at most one FFN after it (`-` dense, `E` MoE).
    """
    blocks, sharing = [], p["dsa"]["sharing"].split(",")
    if len(p["hybrid_layer_pattern"]) != p["n_layers"]: raise ValueError("hybrid_layer_pattern doesn't match n_layers")
    for ch, share in zip(p["hybrid_layer_pattern"], sharing, strict=True):
        if ch in "M*": blocks.append({"mixer": ch, "ffn": "none", "index": share})
        else: blocks[-1]["ffn"] = {"-": "dense", "E": "moe"}[ch]
    gdp, moe, dsa = p["gdp"], p["moe"], p["dsa"]
    return {
        "num_hidden_layers": len(blocks), "hidden_size": p["dim"], "vocab_size": p["vocab_size"],
        "max_position_embeddings": max(p.get("max_position_embeddings") or 0, p.get("max_seq_len") or 128_000),
        "intermediate_size": p["hidden_dim"], "num_attention_heads": p["n_heads"], "num_key_value_heads": p["n_kv_heads"], "head_dim": p["head_dim"],
        "layer_types": ["linear_attention" if b["mixer"] == "M" else "full_attention" for b in blocks],
        "ffn_layer_types": [b["ffn"] for b in blocks],
        "index_topk": dsa["topk"], "index_head_dim": dsa["head_dim"],
        "index_topk_pattern": [{"full": "F", "shared": "S", "off": "D"}[b["index"]] for b in blocks],
        "linear_num_key_heads": gdp["n_qk_heads"], "linear_num_value_heads": gdp["n_v_heads"],
        "linear_key_head_dim": gdp["qk_head_dim"], "linear_value_head_dim": gdp["v_head_dim"],
        "linear_conv_kernel_dim": gdp["conv_kernel_size"], "linear_num_householder": gdp["num_householder"],
        "num_residual_streams": p["residual"]["wide_residual"]["num_residuals"],
        "wide_residual_max_forget": p["residual"]["wide_residual"]["retention"]["max_forget"],
        "n_routed_experts": moe["num_experts"], "num_experts_per_tok": moe["num_experts_per_tok"],
        "moe_intermediate_size": moe["expert_hidden_dim"], "moe_latent_size": moe["expert_latent_dim"],
        "shortcut_moe": moe["shortcut_moe_pos1"], "num_shared_experts": moe["num_shared_experts"],
    }


def from_config(m):
    """The facts a published config states, in the simulator's letters."""
    d = config(m)
    if "hybrid_layer_pattern" in d and "gdp" in d: d = mistral_hybrid(d)
    c = d.get("text_config") or d; g = c.get; o = {}
    L = o["L"] = c["num_hidden_layers"]; o["d"] = c["hidden_size"]; o["v"] = g("unpadded_vocab_size") or c["vocab_size"]   # Inkling pads its table
    H = g("num_attention_heads") or 0; o["H"] = H
    squeezed = g("compress_ratios"); o["KV"] = 1 if squeezed else g("num_key_value_heads") or H
    if g("head_dim"): o["hd"] = g("head_dim")
    pat = g("hybrid_override_pattern") or ("".join({"mamba": "M", "moe": "E", "attention": "*"}[x] for x in g("layers_block_type")) if g("layers_block_type") else None)
    lt, la, dsa, msa = g("layer_types"), g("linear_attn_config"), g("dsa_config") or {}, g("sparse_attention_config") or {}
    # DeepSeek-V4.x: 0 is a sliding window only, and r squeezes r tokens into one (1 keeps every token, 128 is HCA)
    if squeezed: a = "".join("w" if x == 0 else "s" if x == 1 else "h" if x == 128 else "c" for x in squeezed[:L])
    elif pat: a = "".join({"M": "m", "*": "f", "E": "-"}[x] for x in pat)
    elif g("state_size"): a = "m" * L
    elif g("no_rope_layers") and g("attention_chunk_size"): a = "".join("b" if x else "f" for x in c["no_rope_layers"])   # Llama 4: RoPE layers are chunked
    elif g("local_layer_ids") is not None: a = "".join("w" if i in c["local_layer_ids"] else "f" for i in range(L))   # Inkling 2
    elif lt:
        # index_topk_pattern: per layer, F or S is sparse (own or shared picks), D is dense
        sparse = g("index_topk_pattern") or ["F" if g("indexer_budget") else "D"] * L
        a = "".join({"linear_attention": "l", "deepseek_sparse_attention": "s", "indexed_attention": "s", "conv": "v", "sliding_attention": "w", "full_attention": "s" if sparse[i] in "FS" else "f"}[x] for i, x in enumerate(lt))
    elif la: a = "".join("s" if i + 1 in dsa.get("dsa_layers", []) else "f" if i + 1 in la["full_attn_layers"] else "l" for i in range(L))
    elif g("full_attention_interval"): a = "".join("f" if (i + 1) % c["full_attention_interval"] == 0 else "l" for i in range(L))
    elif g("global_attention_every_n_layers"): a = "".join("f" if (i + 1) % c["global_attention_every_n_layers"] == 0 else "w" for i in range(L))   # Ergo
    elif g("sliding_window_pattern"): a = "".join("f" if (i + 1) % c["sliding_window_pattern"] == 0 else "w" for i in range(L))
    elif g("index_topk"): a = "s" * L
    elif msa.get("use_sparse_attention"): a = "".join("s" if x else "f" for x in msa["sparse_attention_freq"][:L])
    elif g("sliding_window") and g("use_sliding_window", True): a = "w" * L
    else: a = "f" * L
    o["a"] = a
    # DeepSeek-V4.x: one stored vector per position serves as both key and value, and every layer also sees a sliding window.
    # Written as 0 or 1, so a wrong flag either way is caught.
    o["kvl"], o["sw"] = int(bool(squeezed)), int(bool(squeezed) and "s" in a)
    if squeezed:
        o["win"] = c["sliding_window"]
        if "c" in a: o["cr"], = {x for x in squeezed[:L] if x not in (0, 1, 128)}
    E = o["E"] = g("n_routed_experts") or g("num_local_experts") or g("num_experts") or 0
    o["K"] = (g("num_experts_per_tok") or g("num_experts_per_token") or g("top_k_experts") or 0) if E else 0
    if g("state_size"): t = "-" * L
    elif pat: t = "".join("e" if x == "E" else "-" for x in pat)
    elif g("ffn_layer_types"): t = "".join({"none": "-", "dense": "p", "moe": "e"}[x] for x in c["ffn_layer_types"])
    elif not E: t = "p" * L
    elif g("num_hash_layers"): t = "H" * c["num_hash_layers"] + "e" * (L - c["num_hash_layers"])
    elif g("moe_layers"): t = "".join("e" if i in c["moe_layers"] else "p" for i in range(L))
    elif isinstance(g("moe_layer_freq"), list): t = "".join("e" if x else "p" for x in c["moe_layer_freq"][:L])
    elif g("mlp_layer_types"): t = "".join({"dense": "p", "sparse": "e"}[x] for x in c["mlp_layer_types"][:L])
    elif E and g("num_dense_blocks") is not None: t = "p" * c["num_dense_blocks"] + "e" * (L - c["num_dense_blocks"])
    else: k = g("first_k_dense_replace") or 0; t = "p" * k + "e" * (L - k)
    o["t"] = t
    if g("moe_intermediate_size"): o["ef"] = g("moe_intermediate_size")
    elif E and g("num_local_experts"): o["ef"] = g("intermediate_size")   # Mixtral-style configs size each expert with intermediate_size
    elif E and g("intermediate_size") and not (g("first_k_dense_replace") or g("num_dense_blocks") or g("mlp_layer_types")): o["ef"] = c["intermediate_size"]   # all-MoE configs
    if g("dense_intermediate_size") and "p" in t: o["ff"] = c["dense_intermediate_size"]
    if g("mlp_layer_types") and "p" in t: o["ff"] = c["intermediate_size"]
    if g("first_dense_intermediate_size") and "p" in t: o["ff"] = c["first_dense_intermediate_size"]
    if g("first_k_dense_replace") and "p" in t and "e" in t and g("intermediate_size") and "ff" not in o: o["ff"] = c["intermediate_size"]   # leading dense layers
    if g("moe_latent_size") or g("routed_expert_hidden_size"): o["lat"] = g("moe_latent_size") or g("routed_expert_hidden_size")
    if g("kv_lora_rank"): o["mla"] = c["kv_lora_rank"] + (g("qk_rope_head_dim") or 0)
    if g("kv_lora_rank") and g("qk_rope_head_dim"): o["mlaPos"] = c["qk_rope_head_dim"]
    if g("index_head_dim") and set("sc") & set(a): o["idx"] = c["index_head_dim"]
    if dsa and "s" in a: o["idx"] = dsa["index_head_dim"]
    # MiniMax Sparse Attention: one index key per token; picks are whole blocks
    if msa and "s" in a: o["idx"] = msa["sparse_index_dim"]
    o["pb"] = msa["sparse_block_size"] if msa and "s" in a else None
    o["plb"] = msa["sparse_local_block"] if msa and "s" in a else None   # newest blocks always read, within the top-k
    if g("indexer_head_dim") and "s" in a: o["idx"] = c["indexer_head_dim"] * (g("indexer_kv_heads") or 1)
    o["ib"] = c["indexer_compress_ratio"] if g("indexer_compress_ratio") and "s" in a else None
    if g("num_global_key_value_heads"): o["KVg"] = c["num_global_key_value_heads"]
    if g("global_head_dim"): o["hdg"] = c["global_head_dim"]
    if la: o["sum"] = la["num_heads"] * la["head_dim"] ** 2
    elif g("linear_num_value_heads"): o["sum"] = c["linear_num_value_heads"] * c["linear_key_head_dim"] * c["linear_value_head_dim"]
    if pat: o["sum"] = c["mamba_num_heads"] * c["mamba_head_dim"] * c["ssm_state_size"]
    if g("state_size"): o["sum"] = c["hidden_size"] * c["expand"] * c["state_size"]
    # A recurrent layer also keeps its last few inputs for a short convolution: kernel - 1 of them, which is all the next
    # step needs (vLLM's state shapes). Some implementations keep a full kernel's worth, to make updates simpler.
    if la: o["conv"] = 3 * la["num_heads"] * la["head_dim"] * (la["short_conv_kernel_size"] - 1)
    elif g("linear_num_value_heads"):
        # q, plus one key and value per Householder step (Gated DeltaProduct has several, Gated DeltaNet one)
        k, v = c["linear_num_key_heads"] * c["linear_key_head_dim"], c["linear_num_value_heads"] * c["linear_value_head_dim"]
        o["conv"] = (k + (g("linear_num_householder") or 1) * (k + v)) * (c["linear_conv_kernel_dim"] - 1)
    if pat: o["conv"] = (c["mamba_num_heads"] * c["mamba_head_dim"] + 2 * c["n_groups"] * c["ssm_state_size"]) * (c["conv_kernel"] - 1)
    if g("state_size"): o["conv"] = c["hidden_size"] * c["expand"] * (c["conv_kernel"] - 1)
    if "w" in a: o["win"] = g("sliding_window") or g("local_attention_window") or c["sliding_window_size"]
    if "b" in a: o["blk"] = c["attention_chunk_size"]
    if set("sc") & set(a): o["top"] = g("index_topk") or g("indexer_budget") or dsa.get("index_topk") or msa.get("sparse_topk_blocks", 0) * msa.get("sparse_block_size", 0)
    if (g("n_group") or 1) > 1: o["grp"], o["gk"] = c["n_group"], c["topk_group"]
    # Sparse layers share picks only where the config says so. None means none are shared, so a pattern it doesn't list is caught.
    if set("sc") & set(a): o["share"] = None
    if "shared" in (g("indexer_types") or []): o["share"] = "".join("1" if x == "shared" else "0" for x in c["indexer_types"][:L])
    if "S" in (g("index_topk_pattern") or []): o["share"] = "".join("1" if x == "S" else "0" for x in c["index_topk_pattern"])
    # DeepSeek-V4.1: compressed layers reuse the picks (share) and the compressed cache (kvs) of the last source layer
    if g("index_source_layer_ids"): o["share"] = "".join("1" if squeezed[i] and i not in c["index_source_layer_ids"] else "0" for i in range(L))
    o["kvs"] = "".join("1" if squeezed[i] and i not in c["kv_source_layer_ids"] else "0" for i in range(L)) if g("kv_source_layer_ids") else None
    # Mistral Large 4: each layer names the layer whose cache it reads
    o["kvsrc"] = None
    if isinstance(g("kv_source_layers"), list) and any(x != i for i, x in enumerate(c["kv_source_layers"][:L])):
        o["kvsrc"] = list(c["kv_source_layers"][:L]); o["kvs"] = "".join("0" if x == i else "1" for i, x in enumerate(o["kvsrc"]))
    o["contextWindow"] = g("max_position_embeddings") or g("model_max_length")
    # a short-convolution layer keeps its last kernel - 1 inputs (LFM)
    o["vconv"] = c["hidden_size"] * (c["conv_L_cache"] - 1) if "v" in a else None
    # shared experts, where the config counts them
    shared = g("n_shared_experts") if g("n_shared_experts") is not None else g("num_shared_experts")
    if E and shared is not None: o["on"] = shared
    elif E and g("shared_intermediate_size"): o["on"] = 1   # a shared expert's size, but no count
    o["ares"] = g("attn_res_block_size") or g("n_layers_per_attn_res_block")   # attention residuals: the running total is saved every this many layers
    o["kvc"] = g("sconv_kernel_size")   # keys and values pass through a short convolution of this many tokens (Inkling 2)
    o["rel"] = g("rel_extent")   # how far back a learned relative position bias reaches
    lc = g("loop_config")   # layers core_start to core_end - 1 run num_passes times
    o["loop"] = [lc["core_start"] + 1, lc["core_end"], lc["num_passes"]] if lc else None
    o["lanes"] = g("hc_mult") or g("hc_count") or g("num_residual_streams") or 1
    if g("linear_num_key_heads"): o["LKH"] = c["linear_num_key_heads"]
    if g("hc_count"): o["gres"] = 1   # gated residual: streams are read and written through gates, not mixed
    # wide residual: fixed read and write weights, and each stream fades a little. Written as 0 or 1, so a wrong flag either way is caught.
    o["wres"] = int(g("wide_residual_max_forget") is not None)
    if o["wres"]: o["gres"] = 1
    o["sc"] = int(bool(g("shortcut_moe")))   # the routed experts read the block's input, alongside attention
    if g("linear_num_value_heads"): o["LH"] = c["linear_num_value_heads"]
    if "p" in t and "-" in t: o["ff"] = c["intermediate_size"]   # dense FFN width, for models that mix dense, MoE and FFN-less layers
    if g("ngram_size"): o["ngram"] = c["ngram_size"]
    # layers that use the n-gram table: DeepSeek counts from 0, Qwen's ple_layer_ids from 1
    o["ngl"] = [i + 1 for i in c["engram_layer_ids"]] if g("engram_layer_ids") else list(c["ple_layer_ids"]) if g("ple_layer_ids") else None
    if g("engram_max_ngram_size"): o["ngram"] = c["engram_max_ngram_size"]
    # two-step picking: the first layer here keeps the best blocks, later layers pick inside them
    o["cand"] = [c["candidate_source_layer_id"] + 1, c["candidate_topk_blocks"], c["candidate_block_size"]] if (g("candidate_source_layer_id") or -1) >= 0 else None
    # DSpark: the extra layers draft a block of tokens in one pass
    o["guess"] = None
    if g("dspark_block_size"): o["mtp"], o["mtpd"], o["guess"] = c["num_nextn_predict_layers"], c["dspark_block_size"], "block"
    mc = d.get("mtp_config")
    # Inkling 2's built-in drafter: its block holds the last verified token plus block_size - 1 masks
    if mc and mc.get("block_size"): o["mtp"], o["mtpd"], o["guess"] = mc["num_hidden_layers"], mc["block_size"] - 1, "block"
    draft = draft_config(m)
    if draft and draft.get("dspark_block_size"): o["mtp"], o["mtpd"], o["guess"] = draft["num_hidden_layers"], draft["dspark_block_size"], "block"
    elif draft and draft.get("dflash_config"):
        # DFlash-2's block includes the last verified token, so it drafts one fewer; a DSpark drafter drafts the whole block
        block = draft.get("block_size") or draft["dflash_config"]["block_size"]
        dspark = any("DSpark" in x for x in draft.get("architectures") or [])
        o["mtp"], o["mtpd"], o["guess"] = draft["num_hidden_layers"], block if dspark else block - 1, "block"
    elif draft and draft.get("block_size") and any("DSpark" in x for x in draft.get("architectures") or []): o["mtp"], o["mtpd"], o["guess"] = draft["num_hidden_layers"], draft["block_size"], "block"
    elif draft and (draft.get("mtp") or {}).get("dspark"): o["mtp"], o["mtpd"], o["guess"] = draft["mtp"]["n_layers"], draft["mtp"]["depth"], "block"   # Mistral's params.json
    return o


def stated(m):
    """What models.json says, in the same terms as from_config."""
    return {**SPEC[m["name"]], "contextWindow": m["contextWindow"]}


if __name__ == "__main__":
    bad = 0
    for m in RAW:
        want = stated(m)
        for k, v in from_config(m).items():
            # For simulator settings, a missing fact, None and 0 all mean "not there". A context window must match exactly.
            same = want.get(k) == v if k == "contextWindow" else (want.get(k) or 0) == (v or 0)
            if not same:
                bad += 1
                print(f"{m['name']}: {k} is {str(want.get(k))[:50]!r} in models.json, but {str(v)[:50]!r} in {m['config']}")
    print(f"{len(RAW)} models checked, {bad} difference{'s' if bad != 1 else ''}")
    raise SystemExit(bad > 0)
