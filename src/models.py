"""Turns models.json into what the pages and the simulator use. Every model fact comes from models.json."""
import json
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "models.json").read_text())
FAMILIES, RAW = DATA["families"], DATA["models"]
CHECKED = date.fromisoformat(DATA["checked"])
ATTENTION = {"full": "f", "sliding window": "w", "chunked": "b", "sparse": "s", "linear": "l", "CSA": "c", "HCA": "h", "state space": "m", "short convolution": "v", None: "-"}
FFN = {"dense": "p", "MoE": "e", "MoE, hash routing": "H", None: "-"}
POSITION = {"RoPE": "r", "scaled RoPE": "y", "NoPE": "n", "relative bias": "x", None: "-"}
# Attention letter -> design choices it means
LOOKS = {"f": ["Full attention"], "w": ["Sliding window attention"], "b": ["Chunked attention"], "s": ["Sparse attention"], "l": ["Linear attention"], "c": ["Compressed attention", "Sliding window attention", "Sparse attention"], "h": ["Compressed attention", "Sliding window attention"], "m": ["State space model (SSM)"], "v": ["Short convolution"]}
WORDS = {"f": "full", "w": "window", "b": "chunked", "s": "sparse", "l": "linear", "m": "state space", "v": "short conv"}


def expand(layers):
    """One dict per layer, with every count and repeat written out."""
    out = []
    for x in layers:
        if "repeat" in x: out += expand(x["of"]) * x["repeat"]
        else: out += [x] * x.get("count", 1)
    return out


def length(n):
    if n is None: return "No set limit listed"
    return f"{round(n / 1e6)}M" if n >= 1e6 else f"{round(n / 1000)}K"


def moe(m): return m.get("ffn", {}).get("moe")


def sim(m):
    """Settings for the simulator."""
    rows = expand(m["layers"]); h = m.get("heads", {}); kv = m.get("kvCache", {}); at = m.get("attention", {}); e = moe(m)
    s = dict(n=m["name"], fam=m["family"], L=len(rows), d=m["hiddenSize"], v=m["vocabulary"], ctx=length(m["contextWindow"]), hf=m["huggingFace"],
             H=h.get("count", 0), KV=h.get("kvHeads", 0), hd=h.get("size", 0), lanes=m["residualStreams"],
             a="".join(ATTENTION[r.get("attention")] for r in rows), t="".join(FFN[r.get("ffn")] for r in rows), p="".join(POSITION[r.get("position")] for r in rows),
             E=e["experts"] if e else 0, K=e["perToken"] if e else 0, on=e.get("sharedCount", 1) if e and e["sharedExpert"] in ("yes", "dense FFN") else 0,
             ff=m.get("ffn", {}).get("denseSize", 0), ef=e["size"] if e else 0,
             mtp=m["mtp"].get("layers", 0), mtpd=m["mtp"].get("depth", 0), bits=m["bits"]["main"] if m["bits"] else 0)
    if e and e["sharedExpert"] == "dense FFN": s["onPlain"] = 1
    if m["bits"] and "experts" in m["bits"]: s["ebits"] = m["bits"]["experts"]
    if m["mtp"]["status"] == "not checked": s["mtpq"] = 1
    if "mla" in kv: s["mla"], s["mlaRaw"] = kv["mla"]["latent"], kv["mla"]["full"]
    if "position" in kv.get("mla", {}): s["mlaPos"] = kv["mla"]["position"]
    for src, pairs in ((kv, {"indexKey": "idx", "state": "sum", "conv": "conv"}), (at, {"window": "win", "chunk": "blk", "topK": "top", "indexBlock": "ib", "linearHeads": "LH", "linearKeyHeads": "LKH", "linearName": "lname"}), (h, {"globalKvHeads": "KVg", "globalSize": "hdg"}), (e or {}, {"groups": "grp", "groupsKept": "gk", "latentSize": "lat"}), (m, {"ngram": "ngram"})):
        for k, v in pairs.items():
            if k in src: s[v] = src[k]
    if kv.get("sizeKnown") is False: s["noSize"] = 1
    if m.get("oneJobPerLayer"): s["one"] = 1
    # Streams that are read and written with weights, but not mixed. "wide" streams also fade a little at each write.
    if m.get("residualKind") in ("gated", "wide"): s["gres"] = 1
    if m.get("residualKind") == "attention": s["ares"] = m["residualBlock"]
    if "c" in s["a"]: s["cr"] = at.get("csaRatio", 4)
    if at.get("sparseWindow"): s["sw"] = 1
    if "pickBlock" in at: s["pb"] = at["pickBlock"]
    if "kvConv" in at: s["kvc"] = at["kvConv"]
    if "relExtent" in at: s["rel"] = at["relExtent"]
    if "loop" in m: s["loop"] = [m["loop"]["first"], m["loop"]["last"], m["loop"]["passes"]]
    if "localBlocks" in at: s["plb"] = at["localBlocks"]
    if kv.get("oneVector"): s["kvl"] = 1
    if "shortConv" in kv: s["vconv"] = kv["shortConv"]   # numbers a short-convolution layer keeps: its last few inputs
    if any(r.get("sharedKV") or r.get("kvFrom") for r in rows): s["kvs"] = "".join("1" if r.get("sharedKV") or r.get("kvFrom") else "0" for r in rows)
    # kvFrom names the (1-based) layer whose cache a layer reads, when it isn't the nearest one before it
    if any(r.get("kvFrom") for r in rows): s["kvsrc"] = [r["kvFrom"] - 1 if r.get("kvFrom") else i for i, r in enumerate(rows)]
    if "ngramLayers" in m: s["ngl"] = m["ngramLayers"]
    if "candidates" in at: s["cand"] = [at["candidates"][k] for k in ("layer", "blocks", "blockSize")]
    if m["mtp"].get("kind") == "block": s["guess"] = "block"
    if m["mtp"].get("repo"): s["mtpsep"] = 1   # the drafter is a separate, optional download
    if m.get("residualKind") == "wide": s["wres"] = 1
    if e and e.get("shortcut"): s["sc"] = 1
    if any(r.get("sharedIndex") for r in rows): s["share"] = "".join("1" if r.get("sharedIndex") else "0" for r in rows)
    return s


def choices(s):
    """Design choice -> "y" (yes) or "q" (not checked)."""
    y = {}; a, t, p = set(s["a"]) - {"-"}, set(s["t"]) - {"-"}, set(s["p"])
    for k in sorted(a):
        for o in LOOKS[k]: y[o] = "y"
    if a - {"l", "m", "v"}:
        if "mla" in s: y["Multi-head latent attention (MLA)"] = "y"
        else: y["Grouped-query attention (GQA)" if s["KV"] < s["H"] else "Multi-head attention (MHA)"] = "y"
    if a & {"l", "m"}: y["Recurrent state"] = "y"
    if "p" in t: y["Dense FFN"] = "y"
    if t & {"e", "H"}: y["MoE with a shared expert" if s["on"] else "Mixture of experts (MoE)"] = "y"
    if "H" in t: y["Hash routing"] = "y"
    if "lat" in s: y["Latent MoE"] = "y"
    if s.get("sc"): y["Shortcut MoE"] = "y"
    if p & {"r", "y"}: y["Rotary embeddings (RoPE)"] = "y"
    if "y" in p: y["RoPE scaling"] = "y"
    if "n" in p: y["No positional encoding (NoPE)"] = "y"
    if "x" in p: y["Relative position bias"] = "y"
    y["Attention residuals" if s.get("ares") else "Hyper-connections" if s["lanes"] > 1 else "Residual connection"] = "y"
    if s.get("kvs"): y["Cross-layer KV sharing"] = "y"
    if s.get("guess") == "block": y["Block drafting"] = "y"
    elif s.get("mtpq"): y["Multi-token prediction (MTP)"] = "q"
    else: y["Multi-token prediction (MTP)" if s["mtp"] else "Standard decoding"] = "y"
    for b in sorted({s["bits"], s.get("ebits", 0)} - {0}): y[f"{b}-bit"] = "y"
    return y


def look_label(s):
    n = Counter(x for x in s["a"] if x != "-")
    if set("ch") & set(n): return " + ".join(x for x, k in (("CSA", "c"), ("HCA", "h"), ("sparse", "s"), ("window", "w")) if k in n)
    if len(n) > 1: return " + ".join(f"{c} {WORDS[k]}" for k, c in n.most_common())
    k = next(iter(n)); return f"Sliding window ({s['win']:,})" if k == "w" else WORDS[k].capitalize()


def notes_label(s):
    a = set(s["a"]) - {"-"}; base = ""
    if a - {"l", "m", "v"}: base = "MQA, compressed" if a & {"c", "h"} else "MLA" if "mla" in s else "MQA" if s["KV"] == 1 else "GQA" if s["KV"] < s["H"] else "MHA"
    if s.get("kvs"): base += ", shared"
    if not a & {"l", "m"}: return base
    return base + " + state" if base else "Recurrent state"


def row(m, s):
    """One row of the model tables: (name, layers, attention, KV cache, experts, used, shared expert, context window, MTP, Hugging Face, layer strip)."""
    e = moe(m); g = m["mtp"]["status"]
    on = "-" if not e else {"yes": str(s["on"]), "dense FFN": "Dense FFN", "not listed": "None listed", "none": "None"}[e["sharedExpert"]]
    strip = None
    if m["showLayers"]:
        swap = str.maketrans("H", "e")
        strip = [list("".join(x if x != "-" else y for x, y in zip(s["a"], s["t"])).translate(swap))] if m.get("oneJobPerLayer") else [list(s["a"]), list(s["t"].translate(swap))]
    return (m["name"], s["L"], look_label(s), notes_label(s), s["E"], s["K"], on, s["ctx"], "Block drafting" if s.get("guess") == "block" else {"built in": "MTP", "not checked": "?", "not listed": "None listed", "none": "None"}[g], m["huggingFace"], strip)


SPEC = {m["name"]: sim(m) for m in RAW}
MODELS = list(SPEC.values())
PICK = {n: choices(s) for n, s in SPEC.items()}
FAM = [(f["id"], f["name"], f["about"], f["points"], [row(m, SPEC[m["name"]]) for m in RAW if m["family"] == f["id"]]) for f in FAMILIES]


def families(option): return [f[0] for f in FAM if any(PICK[m[0]].get(option) == "y" for m in f[4])]
