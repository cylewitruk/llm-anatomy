"""Links terms to where they're explained: the part of the guide about them, or the glossary, which also shows as a tip."""
import html
import re

from glossary import G

# Words (regex) -> where they're explained. The glossary page links to its own entries instead.
GUIDE = {
    r"full attention|full(?= (?:one|layers?)\b)": "attention-full-attention", r"sliding[- ]window(?: attention)?s?|[\d,]+-token (?:sliding )?window": "attention-sliding-window-attention",
    r"chunked attention": "attention-chunked-attention", r"sparse attention|sparse(?= layers?\b)": "attention-sparse-attention",
    r"linear attention|linear(?= layers?\b| and full\b)|Kimi Delta Attention(?: \(KDA\))?|KDA|Gated DeltaNet": "attention-linear-attention",
    r"compressed attention|CSA|HCA": "attention-compressed-attention",
    r"state space models?|state space|SSM|Mamba(?! \d)": "attention-state-space-model", r"attention": "attention",
    r"KV caches?": "memory", r"multi-head attention|MHA": "memory-multi-head-attention",
    r"grouped-query attention|GQA|multi-query attention|MQA": "memory-grouped-query-attention",
    r"multi-head latent attention|MLA": "memory-multi-head-latent-attention", r"recurrent state": "memory-recurrent-state", r"[Cc]ross-layer KV sharing": "memory-cross-layer-kv-sharing",
    r"[Dd]ense FFNs?": "thinking-dense-ffn", r"FFNs?|MLP|feed-forward networks?": "thinking", r"MoE with a shared expert|shared experts?": "thinking-moe-with-a-shared-expert",
    r"[Mm]ixture of experts(?: \(MoE\))?|MoE|experts?": "moe", r"load balancing": "moe-load-balancing", r"capacity factor": "moe-capacity-factor", r"upcycling|upcycled": "moe-upcycling", r"active (?:parameters|weights)": "g-active-parameters", r"hash routing": "thinking-hash-routing", r"[Ll]atent ?MoE": "thinking-latent-moe", r"[Ss]hortcut MoE": "thinking-shortcut-moe", r"short convolutions?": "attention-short-convolution", r"relative position bias": "position-relative-position-bias", r"looped layers": "g-looped-layers",
    r"absolute position embeddings?": "position-absolute-position-embeddings", r"rotary embeddings|RoPE": "position-rotary-embeddings", r"RoPE scaling|YaRN": "position-rope-scaling", r"[Nn]o positional encoding(?: \(NoPE\))?|NoPE": "position-no-positional-encoding",
    r"positional encoding": "position", r"residual (?:streams?|connections?)": "shortcuts", r"hyper-connections": "shortcuts-hyper-connections", r"[Aa]ttention residuals": "shortcuts-attention-residuals",
    r"speculative decoding": "guessing", r"[Mm]ulti-token prediction(?: \(MTP\))?|MTP": "guessing-multi-token-prediction", r"draft models?": "guessing-draft-model", r"block drafting": "guessing-block-drafting", r"prompt lookup": "guessing-prompt-lookup",
    r"quantization|quantized": "bits", r"tokenization|tokenizers?": "t-tokens", r"token IDs?|embeddings?": "t-ids", r"logits?": "t-scores", r"chat templates?": "t-chat",
    r"tokens?": "g-token", r"layers?": "g-layer", r"context windows?": "g-context-window", r"prefix caching|prompt caching|prefix cache": "context-prefix-caching", r"compaction": "context-compaction", r"subagents?": "context-subagents", r"system prompts?": "g-system-prompt", r"stateless": "g-stateless", r"agents?": "g-agent", r"tool definitions?|tool results?|tool use": "g-tool-use", r"context rot": "g-context-rot", r"hidden size": "g-hidden-size", r"quer(?:y|ies), keys? and values?|keys? and values?": "g-query-key-and-value", r"attention heads?": "g-attention-head",
    r"routers?": "g-router", r"softmax": "g-softmax", r"sampling": "g-sampling", r"vocabulary": "g-vocabulary", r"forward pass(?:es)?": "g-forward-pass", r"expert pruning": "pruning-expert-pruning", r"pruning": "pruning", r"calibration data": "g-calibration-data", r"fine-tuning": "specializing-fine-tuning", r"LoRA": "specializing-lora", r"parameter-efficient fine-tuning|PEFT": "g-parameter-efficient-fine-tuning", r"adapters?": "g-adapter", r"few-shot": "g-zero-shot-few-shot", r"hallucinations?": "g-hallucination", r"distillation": "distillation", r"[Mm]odel merging": "merging", r"model soups?": "merging-model-soup", r"task vectors?": "merging-task-arithmetic", r"checkpoint averaging": "merging-model-soup", r"ensembles?": "merging-ensemble", r"shallow safety alignment": "abliteration-why", r"guardrails?": "g-guardrails", r"activation functions?": "g-activation-function", r"memory layers?": "thinking-memory-layers", r"activation sparsity": "thinking-activation-sparsity", r"mixture of depths": "shortcuts-mixture-of-depths", r"early exit": "guessing-self-speculative-decoding", r"self-speculative decoding": "guessing-self-speculative-decoding", r"abliteration": "abliteration", r"refusal direction": "abliteration-difference-in-means", r"activation steering": "abliteration-activation-steering", r"steering vectors?": "abliteration-activation-steering", r"ablation stud(?:y|ies)": "evaluation-ablation-study", r"benchmarks?": "g-benchmark", r"perplexity": "evaluation-perplexity", r"confidence intervals?": "evaluation-confidence-interval", r"LLM as a judge": "evaluation-llm-as-a-judge", r"held-out": "evaluation-held-out-test-set", r"unit tests?": "evaluation-exact-match-and-unit-tests", r"regression tests?": "g-regression-test", r"agent harness": "g-agent-harness", r"sandbox": "g-sandbox", r"hard labels?": "distillation-hard-labels", r"feature distillation": "distillation-feature-distillation", r"soft labels?": "distillation-soft-labels", r"on-policy distillation": "distillation-on-policy-distillation", r"off-policy distillation": "distillation-off-policy-distillation", r"KL divergence": "distillation-forward-kl", r"hidden states?": "g-hidden-state", r"exposure bias": "g-exposure-bias", r"subliminal learning": "g-subliminal-learning", r"self-distillation": "g-self-distillation", r"capacity gap": "g-capacity-gap", r"post-training": "posttraining", r"preference data": "g-preference-data", r"reward models?": "posttraining-reward-model", r"DPO": "posttraining-direct-preference-optimization", r"GRPO": "posttraining-grpo", r"RLAIF": "posttraining-rl-from-ai-feedback", r"RLVR": "posttraining-rl-with-verifiable-rewards", r"reasoning models?": "g-reasoning-model", r"sycophancy": "g-sycophancy", r"KL penalty": "g-kl-penalty", r"over-refusal": "g-over-refusal", r"GPUs?": "g-gpu", r"pretraining": "g-pretraining", r"hyperparameters?": "g-hyperparameter", r"overfitting": "training-overfitting", r"backpropagation": "training-backpropagation", r"gradient descent": "training-gradient-descent", r"gradients?": "training-backpropagation", r"learning rate": "training-learning-rate", r"optimizers?": "training-optimizer", r"checkpoints?": "g-checkpoint", r"cross-entropy": "training-loss", r"weight decay": "g-weight-decay", r"validation loss": "g-validation-loss", r"early stopping": "training-overfitting", r"generalization": "g-generalization", r"reward hacking": "posttraining-hacking", r"PPO": "posttraining-rlhf-with-ppo", r"synthetic data": "data-synthetic-data", r"training data": "data", r"deduplication": "data-deduplication", r"data contamination": "data-decontamination", r"data parallelism": "scale-data-parallelism", r"tensor parallelism": "scale-tensor-parallelism", r"pipeline parallelism": "scale-pipeline-parallelism", r"mixed precision": "scale-mixed-precision", r"gradient checkpointing": "scale-gradient-checkpointing", r"scaling laws?": "scale-scaling-laws", r"expert parallelism": "scale-expert-parallelism", r"model parallelism": "g-model-parallelism", r"optimizer states?": "g-optimizer-state", r"micro-batch(?:es)?": "g-micro-batch", r"GPU hours?": "g-gpu-hour", r"Common Crawl": "g-common-crawl", r"crawlers?": "g-crawler", r"model collapse": "data-collapse", r"decontamination": "data-decontamination", r"data mixture": "data-data-mixture", r"memorization": "g-memorization", r"quality filtering": "data-quality-filtering", r"PII": "g-pii", r"robots\.txt": "g-robots-txt", r"knowledge cutoff": "g-knowledge-cutoff", r"alignment": "g-alignment", r"instruct models?|chat models?": "g-instruct-model", r"constitutional AI|Constitutional AI": "g-constitutional-ai", r"instruction tuning": "posttraining-instruction-tuning", r"domain adaptation": "g-domain-adaptation", r"RLHF": "posttraining-rlhf-with-ppo", r"base models?": "g-base-model", r"unstructured pruning": "g-unstructured-pruning", r"structured pruning": "g-structured-pruning", r"magnitude pruning": "g-magnitude-pruning", r"replay": "g-replay", r"QLoRA": "specializing-qlora", r"RAG|retrieval-augmented generation": "specializing-retrieval-augmented-generation", r"SFT|supervised fine-tuning": "specializing-supervised-fine-tuning", r"continued pretraining": "specializing-continued-pretraining", r"reinforcement learning": "specializing-reinforcement-learning", r"catastrophic forgetting": "specializing-forgetting", r"weights?": "g-parameters", r"special tokens?": "g-special-token", r"stop tokens?": "g-stop-token", r"greedy decoding": "g-greedy-decoding", r"parameters": "g-parameters", r"prefill": "g-prefill",
}
# Short labels in model tables and layer keys
LABEL = {r"full": "attention-full-attention", r"(?:sliding )?window": "attention-sliding-window-attention", r"chunked": "attention-chunked-attention", r"sparse": "attention-sparse-attention", r"linear": "attention-linear-attention", r"state space": "attention-state-space-model", r"compressed": "attention-compressed-attention", r"state": "memory-recurrent-state"}
BASIC = {"attention", "moe", "g-token", "g-layer", "g-gpu", "g-parameters"}   # everywhere, so linked once per page
HERE = {("evaluation", "g-benchmark"), ("evaluation", "g-regression-test"), ("distillation", "g-exposure-bias"), ("distillation", "g-capacity-gap"), ("distillation", "g-subliminal-learning"), ("distillation", "g-self-distillation"), ("context", "g-stateless"), ("context", "g-context-window"), ("context", "g-context-rot"), ("posttraining", "specializing-supervised-fine-tuning"), ("data", "g-crawler"), ("data", "g-common-crawl"), ("data", "g-robots-txt"), ("data", "g-knowledge-cutoff"), ("training", "g-checkpoint"), ("training", "g-pretraining")}   # (page, target): the page explains it itself
LEAVE = {"Token", "Layer", "Prompt", "Training, validation and test sets", "Precision and recall"}   # glossary entries whose words are too common to link in the glossary

VOID = {"br", "hr", "img", "input", "meta", "link"}
OFF = {"a", "button", "h1", "h2", "h3", "label", "select", "noscript", "script", "style", "svg", "code", "textarea", "dt", "summary", "cite"}   # no links inside these

slug = lambda t: "g-" + re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


def rule(words):
    """Words with capitals must match exactly. The rest may start with one."""
    return words if re.search(r"[A-Z]", words) or not words[0].isalpha() else f"[{words[0].upper()}{words[0]}]{words[1:]}"


def glossary_words():
    """Glossary words (regex) -> entry id."""
    out = {r"quer(?:y|ies), keys? and values?|keys? and values?": "g-query-key-and-value", r"weights?": "g-parameters", r"heads?": "g-attention-head", r"quantized": "g-quantization"}
    for _, _, rows in G:
        for name, aka, _, _ in rows:
            if name in LEAVE or name.startswith("Query"): continue
            for w in re.split(r", | and ", name) + [x for x in aka.split(", ") if x and (" " in x or not x.islower())]:
                w = re.escape(w if re.search(r"[A-Z]", w[1:]) else w.lower())
                out[w + ("" if w[-1] == "s" else "s?")] = slug(name)
    return out


def compile_rules(rules):
    """One regex, longest words first, and the ids in group order."""
    rows = sorted(((rule(w), i) for k, i in rules.items() for w in alternatives(k)), key=lambda r: -len(r[0]))
    return re.compile(r"(?<![\w-])(?:" + "|".join(f"({w})" for w, _ in rows) + r")(?![\w-])"), [i for _, i in rows]


def alternatives(k):
    """Splits a regex at its outer | signs."""
    out, depth, cur = [], 0, ""
    for c in k:
        depth += (c == "(") - (c == ")")
        if c == "|" and not depth: out.append(cur); cur = ""
        else: cur += c
    return out + [cur]


def for_scripts(page, where, href):
    """The same rules for text that a script writes: kind -> [regex, links]."""
    out = {}
    for kind, (rx, ids) in (("text", TEXT), ("label", SHORT)):
        out[kind] = [rx.pattern.replace(r"(?<![\w-])", r"(^|[^\w-])", 1), ["" if i in ("g-token", "g-layer") and kind == "text" or where[i] == page else href(i) for i in ids], [TIP.get(i, 0) for i in ids]]
    return out


TIP = {slug(t[0]): (t[0], t[2]) for g in G for t in g[2]}   # glossary entry id -> its name and meaning
TEXT, GLOSS, SHORT = compile_rules(GUIDE), compile_rules(glossary_words()), compile_rules({**GUIDE, **LABEL})


def link(body, page, where):
    """Adds links to one page. A term is linked once per heading, table row, pop-up or glossary entry, and never to the page it's on."""
    gloss, stack, seen, basic, entry, out = page == "glossary", [], set(), set(), None, []
    for bit in re.split(r"(<[^>]+>)", body):
        if bit.startswith("<"):
            out.append(bit); tag = re.match(r"</?([\w-]+)", bit)
            if not tag: continue
            t = tag.group(1)
            if bit.startswith("</"):
                while stack and stack.pop()[0] != t: pass
                continue
            cls = (re.search(r'class="([^"]*)"', bit) or [None, ""])[1].split(); id_ = (re.search(r'\sid="([^"]*)"', bit) or [None, ""])[1]
            if t in ("h2", "h3", "tr", "section") or "gi" in cls or "pop" in cls: seen = set()
            if "gi" in cls or "pop" in cls or "ch" in cls: entry = id_
            if "pop" in cls or "gi" in cls: basic = set()
            if t not in VOID and not bit.endswith("/>"): stack.append((t, cls))
            continue
        if not bit.strip() or any(t in OFF or "bx" in c for t, c in stack): out.append(bit); continue
        short = any(t in ("td", "th") and any("mt" in d for _, d in stack) or "k" in c or "stack" in c for t, c in stack)
        own = entry.split("-")[1] if page == "choices" and entry else page   # on the design choices page, a part or pop-up doesn't link to itself
        rx, ids = GLOSS if gloss else SHORT if short else TEXT

        def sub(m):
            i = ids[m.lastindex - 1]
            key = m.group(0) if m.group(0).isupper() else i
            if i == entry or key in seen or not short and i in basic or (page, i) in HERE or not gloss and where[i] == own: return m.group(0)
            seen.add(key)
            if i in BASIC: basic.add(i)
            tip = f' data-term="{html.escape(TIP[i][0])}" data-tip="{html.escape(TIP[i][1])}"' if i in TIP else ""
            return f'<a class="tm" href="#{i}"{tip}>{m.group(0)}</a>'
        out.append(rx.sub(sub, bit))
    return "".join(out)

