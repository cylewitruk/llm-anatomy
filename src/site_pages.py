"""Writes the finished site: one folder per page, shared files, the site map, and a single file for offline use."""
import hashlib
import html
import json
import re
import shutil
from urllib.parse import quote

from adapt_data import ADAPT
from guide_data import CHOICES
from models import FAM, RAW, ROOT
import terms

SITE = "https://cylewitruk.github.io/llm-anatomy/"
REPO = "https://github.com/cylewitruk/llm-anatomy"
OUT = ROOT / "docs"
# Offline file without scripts: still show one page at a time, using only links
ONE_PAGE = "@supports selector(:has(a)){.nojs .page{display:none}.nojs .page:target,.nojs .page:has(:target),body.nojs:not(:has(.page:target)):not(:has(.page :target)) #home{display:block}}"
GOOGLE = "mk9vYAqN0zS9JgwKWqL_n0exmOSY9YeMTNSWG8NvEZU"   # proves to Google Search Console who owns the site
N = len(RAW)
URL = {"home": "", "text": "how-llms-work/", "glossary": "glossary/", "choices": "design-choices/", "simulator": "simulator/", "families": "models/", "compare": "compare/", "sources": "sources/",
       "attention": "attention/", "memory": "kv-cache/", "thinking": "feed-forward-network/", "position": "positional-encoding/", "shortcuts": "residual-connections/", "guessing": "speculative-decoding/", "bits": "quantization/", "context": "context-and-conversations/", "training": "how-training-works/", "data": "training-data/", "scale": "training-at-scale/", "posttraining": "post-training/", "specializing": "fine-tuning/", "pruning": "pruning/", "distillation": "distillation/", "merging": "model-merging/", "abliteration": "abliteration/", "evaluation": "evaluation/", "moe": "mixture-of-experts/",
       **{f[0]: f"models/{f[0]}/" for f in FAM}}
# Page -> (title, description) for search engines and link previews
META = {
    "home": ("LLM Anatomy: how large language models are built", f"An interactive, plain-language guide to how large language models work inside. Explore attention, KV caches and mixture of experts, and compare {N} open models."),
    "text": ("How LLMs work: tokenization and text generation", "How a large language model turns your text into tokens and numbers, and its numbers back into text in any language or code. Includes a tokenizer you can try."),
    "glossary": ("LLM glossary: key AI terms in plain words", "Plain-language meanings of common large language model terms, from tokens, embeddings and attention to LoRA, RAG, quantization and speculative decoding."),
    "choices": ("LLM design choices: how model architectures differ", f"Compare the main design choices in large language models, from attention and KV cache to mixture of experts, and see which of {N} open models use each one."),
    "attention": ("Attention in LLMs: full, sliding window, sparse, linear", "How attention works in large language models, with interactive pictures of full, sliding window, chunked, sparse, linear and compressed attention, plus Mamba."),
    "memory": ("KV cache explained: MHA, GQA, MLA and recurrent state", "What a KV cache is and why it grows, with interactive pictures comparing multi-head, grouped-query and multi-head latent attention, and recurrent state."),
    "thinking": ("Mixture of experts (MoE) and feed-forward networks", "How feed-forward networks and mixture of experts work in large language models: routers, shared experts, hash routing and latent MoE, with interactive pictures."),
    "position": ("Positional encoding explained: absolute positions, RoPE, RoPE scaling, NoPE", "How language models know word order. Interactive pictures of absolute position embeddings, rotary embeddings (RoPE), RoPE scaling methods such as YaRN, and no positional encoding (NoPE)."),
    "shortcuts": ("Residual connections and hyper-connections explained", "Why large language models need residual connections, what the residual stream is, and how hyper-connections use several streams, with interactive pictures."),
    "guessing": ("Speculative decoding explained: MTP, draft models", "How speculative decoding makes language models write faster, with interactive pictures of multi-token prediction, draft models, block drafting and prompt lookup."),
    "bits": ("LLM quantization explained: 16-bit to 2-bit", "What precision and quantization mean for large language models. See how 16-bit, 8-bit, 4-bit and 2-bit numbers are rounded, and how much memory each one saves."),
    "context": ("How LLM chats really work: context, caching, compaction", "The model has no memory. See what it really reads in a chat, how the context window fills up, how prefix caching works, and what compaction loses."),
    "training": ("How LLM training works: loss, gradients, optimizers", "Watch a tiny language model learn in your browser. Interactive pictures of the forward pass, loss, backpropagation, gradient descent, learning rate and overfitting."),
    "data": ("LLM training data: where it comes from, how it's cleaned", "What language models learn from. Try filters that really run: rules, deduplication and quality filtering. Plus data mixtures, contamination and model collapse."),
    "scale": ("Training LLMs at scale: parallelism, ZeRO, scaling laws", "How thousands of GPUs train one model. Interactive pictures of data, tensor, pipeline and expert parallelism, ZeRO, gradient checkpointing and scaling laws."),
    "posttraining": ("LLM post-training explained: SFT, RLHF, DPO and GRPO", "How a language model becomes a helpful assistant. Interactive pictures of instruction tuning, reward models, RLHF with PPO, DPO, RLAIF, RLVR and GRPO."),
    "specializing": ("Fine-tuning LLMs explained: LoRA, QLoRA, RAG and more", "How to make a language model better at one subject. Interactive pictures of prompting, RAG, full fine-tuning, LoRA, QLoRA, continued pretraining, SFT and RL."),
    "moe": ("Mixture of experts (MoE) explained: dense vs MoE models", "How a mixture of experts lets a model store far more while each token uses only a few experts. Interactive pictures of routing, load balancing, capacity, fine-grained experts and real model sizes."),
    "evaluation": ("LLM evaluation explained: benchmarks and error bars", "How to tell whether a language model is really better. Interactive pictures of benchmarks, LLM judges, held-out tests, contamination, confidence intervals and ablation studies."),
    "abliteration": ("Abliteration explained: the refusal direction in LLMs", "How one direction inside a chat model can control refusing, what removing it changes, and what it costs. Interactive pictures of steering, directional ablation and orthogonalization."),
    "merging": ("Model merging explained: soups, SLERP, TIES, DARE", "How several language models are combined into one without training. Interactive pictures of averaging, model soups, SLERP, task arithmetic, TIES, DARE and frankenmerges."),
    "distillation": ("LLM distillation explained: teacher and student models", "How a small language model learns from a big one. Interactive pictures of hard and soft labels, feature and on-policy distillation, and forward and reverse KL."),
    "pruning": ("LLM pruning explained: weights, layers and experts", "How pruning makes a language model smaller. Interactive pictures of weight, neuron, layer and expert pruning, and of REAP, HOPE and expert merging (REAM)."),
    "simulator": ("LLM simulator: step through a language model", f"Follow a sentence through a language model step by step. See tokens, attention, the KV cache, experts and the residual stream change, for {N} open models."),
    "families": ("Open LLM families: Llama, Qwen, DeepSeek and more", f"What makes each open model family different: {', '.join(f[1] for f in FAM[:6])} and more. See the layers, attention and experts of {N} models."),
    "compare": (f"Compare {N} open LLM architectures", f"One searchable table of {N} open language models: layers, attention type, KV cache, experts, context window and multi-token prediction."),
    "sources": ("Sources", "Where the facts on LLM Anatomy come from: published model settings, model code and articles, and what is made up to explain an idea."),
}
for f in FAM:
    names = [m[0] for m in f[4]]
    META[f[0]] = (f"{f[1]} architecture: {names[0]}{' and more' if len(names) > 1 else ''}", f"How {f[1]} models are built: layers, attention, KV cache and experts of {', '.join(names[:3])}{' and others' if len(names) > 3 else ''}, in plain language with pictures.")


def anchors(pages):
    """Every id on the site -> the page it's on."""
    return {i: p for p, body in pages.items() for i in re.findall(r'\sid="([^"]+)"', body)}


def away(i, where, base): return base + URL[i] if i in URL else f"{base}{URL[where[i]]}#{i}"


def relink(text, page, where, base):
    """Turns the one-file links (#id) into links between pages."""
    def href(m):
        tag, i = m.group(0), m.group(2)
        run = re.search(r'data-run="([^"]+)"', tag)
        if run: new = f"{base}{URL['simulator']}#model={quote(run.group(1))}"
        elif i in URL: new = base + URL[i] or "./"
        elif where[i] == page: new = f"#{i}"
        else: new = away(i, where, base)
        return tag.replace(f'href="#{i}"', f'href="{new}"')
    return re.sub(r'<a\b([^>]*?)href="#([^"]+)"[^>]*>', href, text)


def js_ascii(t):
    """Plain ASCII, so a script works even if a viewer guesses the wrong text encoding."""
    return re.sub(r"[^\x00-\x7f]", lambda m: "".join(f"\\u{u:04x}" for u in memoryview(m.group(0).encode("utf-16-le")).cast("H")), t)


def html_ascii(t): return t.encode("ascii", "xmlcharrefreplace").decode()


def ld(x): return '<script type="application/ld+json">' + json.dumps(x, separators=(",", ":")).replace("</", "<\\/") + "</script>"


def labels(i, title, desc, names, gloss, parent):
    """Labels that tell search engines what a page is (schema.org)."""
    url = SITE + URL[i]; site = {"@type": "WebSite", "name": "LLM Anatomy", "url": SITE}
    kind = {"home": "WebSite", "glossary": "DefinedTermSet", "simulator": "WebApplication", "families": "CollectionPage", "choices": "CollectionPage", "compare": "WebPage", "sources": "WebPage"}.get(i, "TechArticle")
    x = {"@context": "https://schema.org", "@type": kind, "name": title, "description": desc, "url": url, "inLanguage": "en", "license": "https://creativecommons.org/licenses/by/4.0/"}
    if kind == "TechArticle": x["headline"] = title; x["image"] = SITE + "social.png"
    if kind == "WebApplication": x["applicationCategory"] = "EducationalApplication"; x["operatingSystem"] = "Any"; x["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "USD"}
    if kind == "DefinedTermSet": x["hasDefinedTerm"] = [{"@type": "DefinedTerm", "name": t[0], "description": t[2], "url": f"{url}#g-{re.sub(r'[^a-z0-9]+', '-', t[0].lower()).strip('-')}"} for g in gloss for t in g[2]]
    if i != "home": x["isPartOf"] = site
    out = [ld(x)]
    if i != "home":
        trail = [("Start here", "home")]
        if i in parent: trail.append((names[parent[i]], parent[i]))
        trail.append((names[i], i))
        out.append(ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": k + 1, "name": n, "item": SITE + URL[p]} for k, (n, p) in enumerate(trail)]}))
    return "".join(out)


def terms_js(page, where, href): return "<script>var TERMS=" + json.dumps(terms.for_scripts(page, where, href), separators=(",", ":")) + "</script>"


def write(order, bodies, pops, nav, css, sim_js, choices_js, adapt_js, flow_js, site_js, pick_js, gloss):
    sim_js, choices_js, adapt_js, flow_js, site_js = map(js_ascii, (sim_js, choices_js, adapt_js, flow_js, site_js)); assert css.isascii() and pick_js.isascii()
    pages = {re.search(r'id="([^"]+)"', b).group(1): b for b in bodies}; where = anchors(pages)
    parent = {i: m.group(1) for i, b in pages.items() if (m := re.search(r'<p class="crumb"><a href="#([\w-]+)"', b)) and m.group(1) != "home"}   # search engines get the same trail as the page
    pages = {i: terms.link(b, i, where) for i, b in pages.items()}; pops = terms.link("".join(pops), "choices", where)
    names = {i: re.search(r'data-t="([^"]+)"', b).group(1) for i, b in pages.items()}; names["home"] = "Start here"
    assert set(pages) == set(URL) == set(META)
    if OUT.exists(): shutil.rmtree(OUT)
    (OUT / "assets").mkdir(parents=True); (OUT / ".nojekyll").write_text("")
    for f in sorted((ROOT / "src" / "static").iterdir()): shutil.copy(f, OUT / f.name)
    ver = {}
    for n, t in (("style.css", css), ("sim.js", sim_js), ("choices.js", choices_js), ("adapt.js", adapt_js), ("flow.js", flow_js), ("site.js", site_js)):
        (OUT / "assets" / n).write_text(t); ver[n] = f"assets/{n}?v={hashlib.sha256(t.encode()).hexdigest()[:8]}"
    def icons(base): return f'<link rel="icon" href="{base}favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{base}apple-touch-icon.png"><meta name="theme-color" content="#534ab7">'
    for i, body in pages.items():
        base = "../" * URL[i].count("/"); t, desc = META[i]; title = t if i == "home" else f"{t} | LLM Anatomy"; url = SITE + URL[i]; e = lambda x: html.escape(x, quote=True)
        cur = f'href="{base + URL[i] or "./"}"'
        menu = relink(nav, i, where, base).replace(cur, cur + ' aria-current="page"', 1)
        f = menu.find('<details class="fam">')
        if f < menu.find('aria-current') < menu.find('</details>', f): menu = menu.replace('<details class="fam">', '<details class="fam" open>', 1)   # a family page keeps its list open
        body = relink(body, i, where, base).replace('class="page"', 'class="page on"', 1)
        extra = relink(pops, i, where, base) if i == "choices" else ""
        js = [f'<script>{pick_js}</script>'] if i == "choices" else []
        if i == "simulator": js.append(terms_js(i, where, lambda t: away(t, where, base))); js.append(f'<script src="{base}{ver["sim.js"]}"></script>')
        if i in {c[0] for c in CHOICES} | set(ADAPT): js.append(f'<script src="{base}{ver["choices.js"]}"></script>')
        if i in ADAPT: js.append(f'<script src="{base}{ver["adapt.js"]}"></script>')
        if i == "text": js.append(f'<script src="{base}{ver["flow.js"]}"></script>')
        js.append(f'<script src="{base}{ver["site.js"]}"></script>')
        old = ""
        if i == "home":   # links from when the site was one page
            m = {k: URL[p] + ("" if k in URL else "#" + k) for k, p in where.items() if p not in ("home", "glossary")}
            old = '<script>(function(){var h=location.hash.slice(1),m=' + json.dumps(m, separators=(",", ":")) + ';if(/^(g|gt)-/.test(h))location.replace("glossary/#"+h);else if(h==="glossary")location.replace("glossary/");else if(m[h]!=null)location.replace(m[h])})()</script>'
        head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">{old}<title>{e(title)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{url}">'
                f'<meta property="og:site_name" content="LLM Anatomy"><meta property="og:type" content="{"website" if i == "home" else "article"}"><meta property="og:title" content="{e(t)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}social.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="LLM Anatomy: how large language models are built"><meta name="twitter:card" content="summary_large_image">'
                + (f'<meta name="google-site-verification" content="{GOOGLE}">' if i == "home" else "") +
                f'{icons(base)}{labels(i, t, desc, names, gloss, parent)}<link rel="stylesheet" href="{base}{ver["style.css"]}"></head>')
        page = f'{head}<body class="nojs"><aside><details open><summary>&#9776; {names[i]}</summary><a class="ttl" href="{base or "./"}">LLM Anatomy</a><nav aria-label="Pages">{menu}</nav></details></aside><main>{body}</main>{extra}{"".join(js)}</body></html>'
        (OUT / URL[i]).mkdir(parents=True, exist_ok=True); (OUT / URL[i] / "index.html").write_text(html_ascii(page))
    (OUT / "404.html").write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | LLM Anatomy</title><meta name="robots" content="noindex">{icons("/llm-anatomy/")}<link rel="stylesheet" href="/llm-anatomy/{ver["style.css"]}"></head><body style="display:block"><main style="margin:0 auto"><h1>Page not found</h1><p class="lead">That page isn\'t here. It may have moved.</p><p><a href="/llm-anatomy/">Go to the start page</a></p></main></body></html>')
    (OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in URL.values()) + "</urlset>\n")
    # One file for offline use, kept out of search results so it doesn't compete with the real pages
    (OUT / "offline.html").write_text(html_ascii(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LLM Anatomy</title><meta name="robots" content="noindex"><link rel="canonical" href="{SITE}"><style>{css}{ONE_PAGE}</style></head><body class="nojs"><aside><details open><summary>Menu</summary><span class="ttl">LLM Anatomy</span><nav aria-label="Pages">{nav}</nav></details></aside><main>{"".join(pages.values())}</main>{pops}<script>{pick_js}</script>{terms_js("simulator", where, "#".__add__)}<script>{sim_js}</script><script>{choices_js}</script><script>{adapt_js}</script><script>{flow_js}</script><script>{site_js}</script></body></html>'))
