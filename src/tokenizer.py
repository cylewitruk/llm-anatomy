"""Trains the small byte-pair encoding (BPE) tokenizer used on the text page. It's a real tokenizer, just with a small vocabulary.

Two extra rules keep the pieces easy to read (see `allowed`), because a small sample would otherwise be learned as whole Chinese, Japanese or Korean sentences."""
import unicodedata
from collections import Counter, defaultdict

from models import ROOT

MERGES = 2400
CJK_MAX = 2


def words(text):
    """Splits text like many real tokenizers do: an optional space, then letters, up to 3 digits, or symbols."""
    kind = lambda ch: {"L": "L", "N": "N"}.get(unicodedata.category(ch)[0], "S" if not ch.isspace() else " ")
    out, i = [], 0
    while i < len(text):
        j = i + 1 if text[i] == " " and i + 1 < len(text) and kind(text[i + 1]) != " " else i
        k = kind(text[j]); e = j + 1
        while e < len(text) and kind(text[e]) == k and not (k == "N" and e - j >= 3): e += 1
        out.append(text[i:e]); i = e
    return out


def allowed(b):
    """True for whole characters, at most CJK_MAX of them Chinese, Japanese or Korean, or for a piece of one character."""
    try: return sum("\u3040" <= c <= "\u30ff" or "\u4e00" <= c <= "\u9fff" or "\uac00" <= c <= "\ud7a3" for c in b.decode()) <= CJK_MAX
    except UnicodeDecodeError: return b[0] >= 0x80 and all(0x80 <= x < 0xC0 for x in b[1:])


def train(text, merges=MERGES):
    """Returns the merge list: pair n makes token 256 + n."""
    seqs = [(list(w.encode()), c) for w, c in sorted(Counter(words(text)).items())]
    counts, where = Counter(), defaultdict(set)
    for n, (s, c) in enumerate(seqs):
        for p in zip(s, s[1:]): counts[p] += c; where[p].add(n)
    out, data, ok = [], {b: bytes([b]) for b in range(256)}, {}

    def fits(p):
        if p not in ok: ok[p] = allowed(data[p[0]] + data[p[1]])
        return ok[p]

    for new in range(256, 256 + merges):
        best = max(((p, c) for p, c in counts.items() if fits(p)), key=lambda x: (x[1], (-x[0][0], -x[0][1])), default=None)
        if not best or best[1] < 2: break
        pair = best[0]; out.append(pair); data[new] = data[pair[0]] + data[pair[1]]
        for n in sorted(where[pair]):
            s, c = seqs[n]
            for p in zip(s, s[1:]): counts[p] -= c
            t, i = [], 0
            while i < len(s):
                if i + 1 < len(s) and (s[i], s[i + 1]) == pair: t.append(new); i += 2
                else: t.append(s[i]); i += 1
            seqs[n] = (t, c)
            for p in zip(t, t[1:]): counts[p] += c; where[p].add(n)
        del counts[pair]
        if new % 100 == 0: counts = +counts
    return out


def merges(*texts):
    return train("\n".join([(ROOT / "src" / "tokenizer_samples.txt").read_text()] * 3 + list(texts)))
