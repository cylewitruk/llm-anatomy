"""Builds the site in docs/."""
import html,json,re
from guide_data import CHOICES
from paper_titles import TITLES
from models import CHECKED,FAM,MODELS,PICK,ROOT,SPEC,families
from glossary import G as GLOSS
from choice_pages import MORE,SIDE,CTRL,INTRO,PLAIN,STATUS,WHICH,PAGE_SRC
import adapt_data as A
from adapt_data import ADAPT
from terms import slug
import text_page,tokenizer
from urllib.parse import quote
from site_pages import REPO
GH='<svg class="ghi" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>'   # GitHub mark (Octicons, MIT)
NAME={f[0]:f[1] for f in FAM}
# Reading order, from the basics to more advanced. The menu, crumbs and previous/next links all follow it.
STEPS=[("The basics",["home","text","context"]),("Inside the model",["choices","attention","memory","position","thinking","moe","shortcuts"]),
("Training",["training","data","scale","posttraining"]),("Smaller and faster",["bits","guessing","pruning","distillation"]),
("Changing a model",["specializing","merging","abliteration","evaluation"])]
OVERVIEW="choices"   # the overview page of "Inside the model"
HUB={"The basics":"home","Inside the model":OVERVIEW}   # pages that introduce a step; its crumbs link to them
ORDER=[k for _,ids in STEPS for k in ids]
TITLE={"home":"Start here","text":"Tokenization and text generation","choices":"Inside the model","simulator":"Model simulator",**{c[0]:c[1] for c in CHOICES},**{k:v[0] for k,v in ADAPT.items()}}
assert sorted(ORDER)==sorted(TITLE.keys()-{"simulator"}),"every topic page has one place in STEPS"
def step(i):
    """The step a page belongs to, linked to the page that introduces it. Those pages need no crumb."""
    if i in HUB.values(): return ""
    g=next(g for g,ids in STEPS if i in ids)
    return f'<a href="#{HUB[g]}">{g}</a>' if g in HUB else g
SUB={"text":"Text in, text out","context":"What a chat really is",OVERVIEW:"The design choices, with pictures","training":"Watch a tiny model learn","data":"What models read, and how it's cleaned",
"scale":"Many chips, one model","posttraining":"How a model becomes an assistant","bits":"Fewer bits per number","guessing":"Guess ahead, check in one pass",
"pruning":"Make a model smaller by removing parts","distillation":"A big model teaches a small one","specializing":"Make a model better at one thing",
"merging":"Blending several models into one","abliteration":"Taking one habit out of a model","evaluation":"Is the changed model really better?",
"simulator":"Follow a sentence through any model","families":f"{len(FAM)} families, one page each","glossary":"Common terms in plain words"}
CARDS="".join(f'<a class="big" href="#{k}"><b>{ {**TITLE,"families":"Model families","glossary":"Glossary"}[k]}</b><span>{SUB[k]}</span></a>' for k in [k for k in ORDER if k in SUB]+["simulator","families","glossary"])
def arrows(pv,nx): return '<div class="pn">'+"".join(f"<span>{x}</span>" for x in (pv,nx))+'</div>'
def flow(i):
    """Previous and next page in reading order."""
    n=ORDER.index(i); pv=ORDER[n-1] if n else None; nx=ORDER[n+1] if n+1<len(ORDER) else "simulator"
    return arrows(f'<a href="#{pv}">&#8592; {TITLE[pv]}</a>' if pv else "",f'<a href="#{nx}">{TITLE[nx]} &#8594;</a>')
KIND={"l":"Linear","s":"Sparse","f":"Full","w":"Sliding window","m":"State space","v":"Short conv","c":"CSA","h":"HCA","p":"Dense FFN","e":"MoE","-":"No FFN"}
CLS={"-":"no"}   # a CSS class can't be "-"
def link(i): return f'<a class="chip" href="#{i}">{NAME[i]}</a>'
def strip(rows):
    if not rows: return ""
    lab=["Attention","FFN"] if len(rows)==2 else ["Layers"]
    used=[]
    for r in rows:
        for x in r:
            if x not in used: used.append(x)
    body="".join(f'<b>{lab[i]}</b><div class="tiles" style="grid-template-columns:repeat({len(r)},1fr)">'+"".join(f'<i class="{CLS.get(x,x)}" title="Layer {j+1}: {KIND[x]}"></i>' for j,x in enumerate(r))+"</div>" for i,r in enumerate(rows))
    return f'<div class="stack">{body}</div><div class="k">'+"".join(f'<span><i class="{CLS.get(x,x)}"></i>{KIND[x]}</span>' for x in used)+"</div>"
def ex(m): return "None (dense FFN)" if not m[4] and "p" in SPEC[m[0]]["t"] else "No separate FFN" if not m[4] else f"{m[4]}, {m[5]} used"
SHORT={"Full attention":"Every earlier word","Sliding window attention":"Only recent words","Sparse attention":"Only the best matches","Linear attention":"Keeps a running summary","Compressed attention":"Combines earlier words","State space model (SSM)":"Summary, no attention","Short convolution":"Last few tokens, fixed weights","Chunked attention":"Only the current chunk",
"Multi-head attention (MHA)":"Most memory","Grouped-query attention (GQA)":"Less memory","Multi-head latent attention (MLA)":"Less memory","Recurrent state":"Never grows","Cross-layer KV sharing":"Shared by layers",
"Dense FFN":"All of it runs","Mixture of experts (MoE)":"A few run","MoE with a shared expert":"A few, plus shared","Hash routing":"A fixed table decides","Latent MoE":"Cheaper, so more run","Shortcut MoE":"Beside attention",
"Absolute position embeddings":"One list per position","Rotary embeddings (RoPE)":"Used almost everywhere","RoPE scaling":"For longer text","No positional encoding (NoPE)":"Adds nothing","Relative position bias":"A score by distance",
"Residual connection":"Most models","Hyper-connections":"More room","Attention residuals":"A mix of saved totals",
"Standard decoding":"One token a step","Multi-token prediction (MTP)":"Extra layers draft","Draft model":"Small model drafts","Block drafting":"Several at once","Prompt lookup":"Repeats what's there",
"16-bit":"Best quality","8-bit":"Half the size","4-bit":"A quarter of the size","2-bit and below":"Tiny"}
assert {o[0] for c in CHOICES for o in c[4]}==set(SHORT) and all(set(v)<=set(SHORT) for v in PICK.values())
POPS=[]
oslug=lambda cid,n: cid+"-"+re.sub(r"[^a-z0-9]+","-",re.sub(r"\(.*?\)","",n).lower()).strip("-")
def tile(cid,j,o):
    pid=f"o-{cid}-{j}"; n,what,good,bad=o; fs=families(n)
    u=f'<p class="use">Used by {" ".join(link(x) for x in fs)}</p>' if fs else ""
    POPS.append(f'<div popover id="{pid}" class="pop" role="dialog" aria-labelledby="{pid}-t"><button class="x" popovertarget="{pid}" popovertargetaction="hide" aria-label="Close">&times;</button><h3 id="{pid}-t">{n}</h3><p class="glm" hidden></p><p>{what}</p><p class="pm"><b class="plus">Good</b> {good}</p><p class="pm"><b class="minus">Bad</b> {bad}</p>{u}<p class="more2"><a href="#{oslug(cid,n)}">See how it works</a></p></div>')
    return f'<button class="tl" data-o="{n}" popovertarget="{pid}" aria-haspopup="dialog"><b><i class="mk"></i>{n}</b><span>{SHORT[n]}</span></button>'
SEL='<div class="pick"><label for="model">Show choices for</label><select id="model"><option value="">No model</option>'+"".join(f'<optgroup label="{f[1]}">'+"".join(f'<option>{m[0]}</option>' for m in f[4])+"</optgroup>" for f in FAM)+'</select><span class="lg" hidden><i class="sw"></i>Uses this</span><span class="lg" hidden><i class="sw q"></i>Not checked</span><a class="lg" href="#simulator" data-run hidden>See it run in the simulator</a></div>'
NONE='<p class="none" hidden>Nothing marked: this model doesn\'t have this part, or its settings don\'t say.</p>'
PAGES=[]
def page(i,title,body,crumb=""):
    PAGES.append((i,title)); return f'<section class="page" id="{i}" data-t="{title}"><p class="crumb">{crumb}</p><h1 tabindex="-1">{title}</h1>{body}{report(title)}</section>'
def report(title):
    """A button to open a GitHub issue about this page, with its title filled in."""
    return f'<p class="report">Spot a mistake? <a href="{REPO}/issues/new?title={quote(title+": ")}">{GH}Report it on GitHub</a></p>'
P=[]
ar='<i class="ar" aria-hidden="true"></i>'
def bx(h,t,s,c=""): return f'<a class="bx {c}" href="#{h}"><b>{t}</b><span>{s}</span></a>'
P.append(page("home","How language models are built",f'''<p class="lead">A guide to how language models work: what's inside them, how they're trained, how they're made smaller and faster, and how each model family does it.</p>
<h2>The basic recipe</h2><p>Nearly every model follows the same steps. Click a purple box to see how that part works.</p>
<div class="flow">{bx("t-tokens","Tokenize","Cut the text into tokens","purple")}{ar}{bx("t-ids","Embed","One list of numbers each","purple")}{ar}<div class="bx"><b>Layers</b><span>Repeated many times</span></div>{ar}{bx("t-scores","Predict next token","Then start again","purple")}</div>
<div class="inner"><b class="cap">Inside each layer</b><div class="flow">{bx("position","Positional encoding","Marks word order, in most models as part of attention","purple")}{ar}{bx("attention","Attention","Looks back","purple")}{ar}{bx("thinking","Feed-forward network","Works on it","purple")}</div><div class="flow" style="margin-top:12px">{bx("shortcuts","Residual connections","A shortcut around attention, and one around the feed-forward network. Each adds its result to a running total.","purple")}</div></div>
<div class="inner"><b class="cap">To make it faster or smaller</b><div class="flow nolines">{bx("memory","KV cache","Notes on earlier words","purple")}{bx("guessing","Speculative decoding","Guesses ahead","purple")}{bx("bits","Precision and quantization","Fewer bits per number","purple")}</div></div>
<h2>Where to go next</h2><div class="cards3">{CARDS}</div>'''+flow("home")))
P.append(page("text",TITLE["text"],text_page.BODY+flow("text"),step("text")))
LAB={**TITLE,**{k:"Tokenization and text generation" for k in ("t-tokens","t-ids","t-scores","t-text","t-chat")},"families":"Model families","compare":"Compare all models","sources":"Sources","mamba":"Mamba",**{c[0]:c[1] for c in CHOICES},**{oslug(c[0],o[0]):o[0] for c in CHOICES for o in c[4]},**{i:t for v in ADAPT.values() for i,t in re.findall(r'id="([^"]+)"><h2[^>]*>([^<]+)',v[4])},**{k:v[0] for k,v in ADAPT.items()},**{i:t.strip() for v in A.RESEARCH.values() for _,h in v for i,t in re.findall(r'id="([^"]+)"[^>]*>(?:<h[23][^>]*>)?([^<]+)',h)},**{'p-'+g[0]:g[1] for v in ADAPT.values() for g in v[3]},**{oslug(k,o[0]):o[0] for k,v in ADAPT.items() for g in v[3] for o in g[3]}}
esc=lambda t: html.escape(t,quote=False)
def term(t):
    n,aka,what,to=t
    return f'<div class="gi" id="{slug(n)}" data-n="{html.escape(n.lower())}"><dt>{esc(n)}'+(f' <span>{esc(aka)}</span>' if aka else "")+f'</dt><dd>{esc(what)}'+(f' <a href="#{to}">See {LAB[to]}</a>' if to else "")+"</dd></div>"
NT=sum(len(g[2]) for g in GLOSS)
P.append(page("glossary","Glossary",f'<p class="lead">{NT} common terms for building and running language models, in plain words.</p><div class="gbar"><label>Find a term <input id="gq" type="search" placeholder="Try: cache, LoRA, MoE"></label><span class="gsort" role="group" aria-label="Order"><button data-o="topic" aria-pressed="true">By topic</button><button data-o="az" aria-pressed="false">A to Z</button></span><span id="gn" aria-live="polite"></span></div><p class="gtop">'+"".join(f'<a class="chip" href="#gt-{g[0]}">{g[1]}</a>' for g in GLOSS)+"</p>"+"".join(f'<section class="gtp" id="gt-{g[0]}"><h2 tabindex="-1">{g[1]}</h2><dl>{"".join(term(t) for t in g[2])}</dl></section>' for g in GLOSS)+'<section class="gtp gaz" hidden><h2>A to Z</h2><dl></dl></section><p class="none" id="gnone" hidden>No matching terms.</p>'))
P.append(page("choices",TITLE["choices"],'<p class="lead">The design choices inside a model. Click any choice to learn more, or pick a model to see what it uses. Each part also has its own page with pictures.</p><p>The last two, precision and speculative decoding, are about running a model. The menu lists them under Smaller and faster.</p>'+SEL+"".join(f'<section class="ch" id="c-{c[0]}"><h2 tabindex="-1"><a href="#{c[0]}">{c[1]}</a> <small>{PLAIN[c[0]]}</small></h2><p class="q">{c[3]}</p><div class="tls">'+"".join(tile(c[0],j,o) for j,o in enumerate(c[4]))+"</div>"+NONE+"</section>" for c in sorted(CHOICES,key=lambda c:ORDER.index(c[0])))+flow("choices"),step("choices")))
VK={"Absolute position embeddings":"abs","Full attention":"full","Sliding window attention":"window","Chunked attention":"block","Sparse attention":"sparse","Linear attention":"linear","Compressed attention":"comp","State space model (SSM)":"ssm","Short convolution":"conv","Multi-head attention (MHA)":"normal","Grouped-query attention (GQA)":"gqa","Multi-head latent attention (MLA)":"mla","Recurrent state":"sum","Cross-layer KV sharing":"xshare","Dense FFN":"plain","Mixture of experts (MoE)":"experts","MoE with a shared expert":"on","Hash routing":"word","Latent MoE":"latent","Shortcut MoE":"shortcut","Rotary embeddings (RoPE)":"rope","RoPE scaling":"str","No positional encoding (NoPE)":"none","Relative position bias":"rel","Residual connection":"one","Hyper-connections":"four","Attention residuals":"ares","Standard decoding":"none","Multi-token prediction (MTP)":"mtp","Draft model":"draft","Block drafting":"block","Prompt lookup":"copy","16-bit":"16","8-bit":"8","4-bit":"4","2-bit and below":"2"}
PREF={"Sliding window attention":["Gemma 4 26B-A4B","Mistral 7B","gpt-oss-120b"],"Sparse attention":["GLM-5.3-Flash","DeepSeek-V3.2","Qwen3.8-Flash-Next"],"Grouped-query attention (GQA)":["GLM-4.5","Qwen3.8-27B","Llama 3.1 8B"],"Dense FFN":["Qwen3.8-27B","Llama 3.1 8B","Gemma 3 27B"]}   # models that mostly use the option
def viz(c,k): return f'<div class="viz" data-c="{c}" data-k="{k}"><noscript>The pictures need JavaScript.</noscript></div>'
def option(c,o,h='h2',tag='',note=''):
    n,what,good,bad=o; like,steps={**MORE,**A.MORE}[n]; fs=families(n)
    pick=list(PREF.get(n,[])); assert all(PICK[x].get(n)=="y" for x in pick),n
    for f in FAM if not pick else []:
        x=[m[0] for m in f[4] if PICK[m[0]].get(n)=="y"]
        if x: pick.append(x[0])
    return f'<section class="opt2" id="{oslug(c,n)}"><{h} class="oh" tabindex="-1">{n}{(' '+tag) if tag else ''}</{h}>{note}<p class="like">{like}</p><p>{what}</p>{viz(c,{**VK,**A.PIC}[n])}<ol>{"".join(f"<li>{x}</li>" for x in steps)}</ol>'+(f'<p class="pm"><b class="plus">Good</b> {good}</p><p class="pm"><b class="minus">Bad</b> {bad}</p>' if good else "")+(f'<p class="use">Used by {" ".join(link(x) for x in fs)}</p>' if fs else "")+(f'<p class="trys">Try it in the simulator: {" ".join(f"""<a class="chip" href="#simulator" data-run="{m}">{m}</a>""" for m in pick[:3])}</p>' if pick and n not in ("16-bit","8-bit","4-bit","Standard decoding") else "")+'</section>'
def side(cid,hd,rows,opts,h='h2',what='Choice'):
    return f'<{h} class="oh">Side by side</{h}><div class="tw"><table class="side"><thead><tr><th scope="col">{what}</th>{"".join(f"""<th scope="col">{x}</th>""" for x in hd)}</tr></thead><tbody>'+"".join(f'<tr><td><a href="#{oslug(cid,o[0])}">{o[0]}</a></td>{"".join(f"<td>{x}</td>" for x in rows[o[0]])}</tr>' for o in opts if o[0] in rows)+'</tbody></table></div>'
def ctrl(cid,how,hint): return f'<p>{how}</p><div class="ctrl" data-ctrl="{cid}"><p><b class="try">Try it</b><span>{hint}</span><em>Stays here as you scroll</em></p><div class="cbody"></div></div>'
def guide(cid,title,qn,plain,intro,body,names,crumb):
    return page(cid,title,f'<div class="dcp"><p class="lead">{qn}</p><p class="plain">In plain words: {plain}</p><p>{intro}</p><p class="jump">{"".join(f"""<a class="chip" href="#{oslug(cid,n)}">{n}</a>""" if isinstance(n,str) else f"""<a class="chip" href="#{oslug(cid,n[0])}">{(n[0]+" "+A.BADGE[n[1]]).strip()}</a>""" for n in names)}</p>{A.legend({n[1] for n in names if not isinstance(n,str)}) if any(not isinstance(n,str) for n in names) else ""}{body}</div>',crumb)
HOW='<h2>How to read the pictures</h2>'
def stat(cid,n):
    """("use"|"research"|"older", replaced by, why) for a choice or an option."""
    if cid in CHOICE_IDS:
        if n in dict(A.RESEARCH.get(cid,[])): return ("research",)
        st=STATUS.get(cid,{}).get(n,("use",))
        assert st[0]!="use" or families(n) or n in RUN_USE, f"{n}: no model on the site uses it, so it can't be In use by default"
        return st
    return A.STATUS_A.get(n,("use",))
RUN_USE={"Draft model","Block drafting","Prompt lookup","2-bit and below"}   # ways to run any model: in use, though no model ships with them
def replaced(cid,st):
    if not st[1]: return f'<p class="repl">{st[2]}</p>'
    names=[f'<a href="#{oslug(cid,x)}">{x}</a>' for x in st[1]]
    return f'<p class="repl">Replaced by {" and ".join(names) if len(names)<3 else ", ".join(names[:-1])+" and "+names[-1]} in most new work. {st[2]}</p>'
WORD={"use":"In use","research":"Research","older":"Older"}
def with_status(cid,hd,rows,names):
    rows={k:v+[WORD[stat(cid,k)[0]]] for k,v in rows.items() if k in names}
    return hd+["Status"],rows
def which(i,text): return A.more(i,"Which one should you use?",text) if text else ""
def about(u,w=""):
    """The page's own line about a source, else the paper's title and year on arXiv."""
    if w: return f": {w}"
    m=re.search(r"arxiv\.org/abs/([\d.]+)",u); t=TITLES.get(m.group(1)) if m else None
    return f": <cite>&ldquo;{html.escape(t[0],quote=False)}&rdquo;</cite> ({t[1]})" if t else ""
def sources(i,items):
    if not items: return ""
    return A.more(i,"Sources",'<ul class="srcs">'+"".join(f'<li><a href="{u}">{n}</a>{about(u,w)}</li>' for n,u,w in items)+'</ul>')
def merged(first,more):
    have={u for _,u,_ in first}
    return first+[x for x in more if x[1] not in have]
def found(html):
    """Every outside source cited in a page's text, once each."""
    seen={}
    for u,n in re.findall(r'<a href="(https?://[^"]+)">([^<]+)</a>',html): seen.setdefault(u,n)
    return [(n,u,"") for u,n in seen.items()]
CHOICE_IDS={c[0] for c in CHOICES}
def choice(c):
    cid,title,qn,intro,opts=c
    extra=viz("shortcuts","without") if cid=="shortcuts" else ""
    res=A.RESEARCH.get(cid,[]); older=[o for o in opts if stat(cid,o[0])[0]=="older" and o is not opts[0]]
    order=[o for o in opts if o not in older]   # in use (and an older foundation that the others build on), then research, then older
    body="".join(option(cid,o,tag=A.BADGE[stat(cid,o[0])[0]],note=replaced(cid,stat(cid,o[0])) if stat(cid,o[0])[0]=="older" else "") for o in order)+"".join(h for _,h in res)+"".join(option(cid,o,tag=A.BADGE["older"],note=replaced(cid,stat(cid,o[0]))) for o in older)
    hd,rows=SIDE[cid]; more,extra_rows=A.RESEARCH_SIDE.get(cid,([],{}))
    rows={k:v+(extra_rows.get(k,[]) if more else []) for k,v in rows.items()}; rows.update({k:v for k,v in extra_rows.items() if k not in rows})
    names=[o[0] for o in order]+[n for n,_ in res]+[o[0] for o in older]
    hd,rows=with_status(cid,hd+more,rows,names)
    table=side(cid,hd,rows,[(n,) for n in names])
    url=dict(A.SRC); src=merged([(n,url[n],w) for n,w in PAGE_SRC.get(cid,[])],found(body+table))
    return guide(cid,title,qn,PLAIN[cid],intro,HOW+ctrl(cid,INTRO[cid],CTRL[cid])+extra+body+table+which(f"{cid}-which",WHICH.get(cid))+sources(f"{cid}-sources",src)+flow(cid),[(n,stat(cid,n)[0]) for n in names],step(cid))
def adapt(cid):
    title,qn,intro,parts,after=ADAPT[cid]
    bar=ctrl(cid,A.INTRO[cid],A.CTRL[cid]); at=A.CTRL_AT.get(cid)   # the slider goes before the first picture it changes
    def tagged(k,n=None): return k not in A.NO_STATUS and n not in A.NO_STATUS_OPT
    def opt(k,o):
        st=stat(cid,o[0]); on=tagged(k,o[0]); return option(cid,o,"h3",tag=A.BADGE[st[0]] if on else "",note=replaced(cid,st) if on and st[0]=="older" else "")
    def table(k,opts):
        hd,rows=A.SIDE[k]; names=[o[0] for o in opts if tagged(k,o[0])]
        if names: hd,rows=with_status(cid,hd,{n:v+([] if n in names else ["&ndash;"]) for n,v in rows.items()},list(rows))
        return side(cid,hd,rows,opts,"h3","Setting" if k=="training-settings" else "Choice")
    body="".join(f'<h2 class="part" id="p-{k}">{h}</h2><p>{t}</p>'+(bar+A.AFTER_CTRL.get(cid,'') if k==at else "")+"".join(opt(k,o) for o in opts)+(table(k,opts) if k in A.SIDE else "") for k,h,t,opts in parts)
    whole=('' if at else HOW+bar)+A.START.get(cid,'')+body+which("specializing-choose" if cid=="specializing" else f"{cid}-which",A.WHICH_A.get(cid))+after
    src=merged(found(intro+whole),found("".join(A.CITE[n] for n in A.EXTRA_SRC.get(cid,[]))))
    return guide(cid,title,qn,A.PLAIN[cid],intro,whole+sources(f"{cid}-sources",src)+flow(cid),[(o[0],stat(cid,o[0])[0]) if tagged(p[0],o[0]) else o[0] for p in parts for o in p[3]],step(cid))
P+=[choice(c) for c in CHOICES]
P+=[adapt(i) for i in ADAPT]
P.append(page("simulator",TITLE["simulator"],'<p class="lead">Follow a sentence through a model, and see what each step passes to the next.</p><div class="simslot"><noscript>The simulator needs JavaScript.</noscript></div><h2>What you can do here</h2><ul><li><b>Pick a model.</b> There are '+str(len(MODELS))+', from Llama and Mistral to DeepSeek, GLM and Qwen.</li><li><b>Pick a text,</b> or type your own.</li><li><b>Go one step, layer or token at a time.</b> Each step shows what comes in and what goes out: the query, key and value, the KV cache, attention, the experts and the residual stream.</li><li><b>Change the design.</b> Swap the attention type, the number of experts, the positional encoding and more.</li></ul><p>Model sizes and layer order come from each model\'s published settings. The words, scores and expert picks are made up to show how it works.</p>'))
P.append(page("families","Model families",'<p class="lead">Pick a family to see its models and what makes it different.</p><div class="ov">'+"".join(f'<a class="ovc" href="#{f[0]}"><h3>{f[1]}</h3><p>{f[2]}</p><span class="tags">'+"".join(f"<span>{m[0]}</span>" for m in f[4])+"</span></a>" for f in FAM)+"</div>"))
def table(ms,fam=False):
    h="<th>Model</th>"+("<th>Family</th>" if fam else "")+"<th>Layers</th><th>Attention</th><th>KV cache</th><th>Experts</th><th>Shared expert</th><th>Context window (tokens)</th><th>MTP</th>"
    r="".join(f'<tr><td><a href="https://huggingface.co/{m[9]}">{m[0]}</a></td>'+(f'<td><a href="#{f[0]}">{f[1]}</a></td>' if fam else "")+f'<td>{m[1]}</td><td>{m[2]}</td><td>{m[3]}</td><td>{ex(m)}</td><td>{m[6]}</td><td>{m[7]}</td><td>{m[8]}</td></tr>' for f,m in ms)
    return f'<div class="tw"><table class="mt"><thead><tr>{h}</tr></thead><tbody>{r}</tbody></table></div>'
KEY='<p class="note">&ldquo;Context window&rdquo; is the limit in the settings. Some models can go further. &ldquo;?&rdquo; means not checked. &ldquo;None listed&rdquo; means the settings file doesn\'t mention it. &ldquo;-&rdquo; means it doesn\'t apply.</p>'
for f in FAM:
    st="".join(f'<h3>{m[0]}</h3>{strip(m[10])}' for m in f[4] if m[10])
    P.append(page(f[0],f[1],f'<p class="lead">{f[2]}</p><h2>What makes it different</h2><ul>{"".join(f"<li>{n}</li>" for n in f[3])}</ul>'+f'<h2>Try it in the simulator</h2><p>Pick a model to follow a sentence through it, step by step.</p><p class="tryl">{" ".join(f'<a class="chip" href="#simulator" data-run="{m[0]}">{m[0]}</a>' for m in f[4])}</p>'+(f'<h2>Layer by layer</h2><p>Each small box is one layer, from first to last.</p>{st}' if st else "")+f'<h2>Models</h2>{table([(f,m) for m in f[4]])}{KEY}<p>See the design choices of: {" ".join(f'<a class="chip" href="#choices" data-pick="{m[0]}">{m[0]}</a>' for m in f[4])}</p>','<a href="#families">Model families</a>'))
P.append(page("compare","Compare all models",f'<p class="lead">All the models in one table. Type to narrow it down.</p><input id="q" type="search" placeholder="Try: linear, MLA, MTP, 1M" aria-label="Filter models"><p id="cnt" class="note" aria-live="polite"></p>{table([(f,m) for f in FAM for m in f[4]],True)}{KEY}'))
P.append(page("sources","Sources",'<p class="lead">Where the facts come from.</p><ul><li><b>Models:</b> each model\'s published settings file, read on '+f'{CHECKED.day} {CHECKED:%B %Y}'+'. Click a model\'s name to see it. Llama and Gemma 3 come from copies by Unsloth.</li><li><b>Filling gaps:</b> for Llama 4, Gemma 4, Nemotron, DeepSeek-V4 and V4.1, Mixtral, MiniMax, Kimi Linear and Mistral 5, some details come from the published model code.</li><li><b>How designs work:</b> the articles below. Some general explanations, such as the good and bad points, don\'t have a listed source.</li><li><b>Precision:</b> how each model was published.</li><li><b>Glossary:</b> general explanations, written without listed sources.</li><li><b>Pictures:</b> the pictures on the topic pages use small made-up examples to show the idea.</li><li><b>Simulator:</b> the parts, sizes and layer order come from the settings. The words, scores, expert picks and chances are made up. KV cache sizes are estimates.</li><li><b>Not checked:</b> anything marked &ldquo;?&rdquo;.</li></ul><h2>About this site</h2><p>Model and company names belong to their owners. This site isn\'t connected to them or approved by them.</p><p>The <a href="'+REPO+'">source</a> is on GitHub. The code is under the MIT license, and the text and pictures are under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p><h2>Articles</h2><ul class="srcs">'+"".join(f'<li><a href="{u}">{n}</a>{about(u)}</li>' for n,u in A.SRC)+"</ul>"))
nav=lambda i,t,c="": f'<a{f" class={chr(34)}{c}{chr(34)}" if c else ""} href="#{i}">{t}</a>'
def group(k,label,links,tree=False): return f'<div role="group" aria-labelledby="nav-{k}"><b id="nav-{k}">{label}</b>'+(f'<div class="tree">{links}</div>' if tree else links)+'</div>'
def over(i,whose): return f'<a href="#{i}" aria-label="{whose}: overview">Overview</a>'
NAV=("".join(group(f"s{n}",f'<span class="vh">Step </span><i>{n}</i> {g}',"".join(over(k,g) if k==OVERVIEW else nav(k,TITLE[k]) for k in ids),True) for n,(g,ids) in enumerate(STEPS,1))
    +group("explore","Explore",nav("simulator",TITLE["simulator"],"star")+nav("compare","Compare all models")
        +'<details class="fam"><summary>Model families</summary><div class="tree">'+over("families","Model families")+"".join(nav(f[0],f[1]) for f in FAM)+'</div></details>')
    +group("ref","Reference",nav("glossary","Glossary")+nav("sources","Sources")+f'<a class="gh" href="{REPO}">{GH}GitHub</a>'))
CSS='''
:root{color-scheme:light;--fg:#1f2328;--mut:#57606a;--line:#d8dee4;--soft:#f6f8fa;--pur:#eeedfe;--purb:#534ab7;--purt:#3c3489;--link:#1d4fa3}
*,*::before,*::after{box-sizing:border-box}html{scroll-padding-top:16px}body{margin:0;background:#fff;color:var(--fg);font:14.5px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;display:grid;grid-template-columns:248px 1fr;min-height:100vh}
aside{border-right:1px solid var(--line);background:var(--soft);position:sticky;top:0;height:100vh;overflow:auto;padding:20px 12px}aside .ttl{display:block;font-weight:700;font-size:16px;padding:0 10px 10px}aside{scrollbar-width:thin}aside nav a{display:block;font-size:14px;line-height:1.3;padding:4px 10px;border-radius:7px;color:var(--fg);text-decoration:none}aside nav a:hover{background:#e9edf2}aside nav a[aria-current]{background:var(--pur);color:var(--purt);font-weight:600}aside nav b{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--fg);padding:14px 10px 5px;display:flex;align-items:center;gap:7px}aside nav>:first-child>b{padding-top:4px}aside nav b i{font-style:normal;flex:none;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--purb);color:#fff;font-size:10.5px;letter-spacing:0}aside .tree{margin-left:18px;padding-left:6px;border-left:1.5px solid var(--line)}aside .fam>summary{display:flex;align-items:center;gap:6px;font-size:14px;line-height:1.3;padding:4px 10px;border-radius:7px;cursor:pointer;list-style:none;font-weight:400}aside .fam>summary::-webkit-details-marker{display:none}aside .fam>summary::after{content:"\\25B8";font-size:11px;color:var(--mut);transition:transform .15s}aside .fam[open]>summary::after{transform:rotate(90deg)}aside .fam>summary:hover{background:#e9edf2}summary{display:none}
main{padding:30px 36px 60px;max-width:1080px;width:100%;min-width:0}.page{display:none;scroll-margin-top:110px}.page.on{display:block}.nojs .page{display:block;margin-bottom:60px}h1{font-size:32px;line-height:1.15;margin:0 0 8px;outline:none}h2{font-size:22px;margin:34px 0 10px;padding-bottom:6px;border-bottom:2px solid var(--fg);line-height:1.2}h3{font-size:16px;margin:18px 0 6px}p{margin:0 0 10px;max-width:68ch}.lead{font-size:17px;color:var(--mut)}.crumb{margin:0;font-size:13px;min-height:20px}.note{color:var(--mut);font-size:13px;margin-top:8px}a{color:var(--link)}.tm{color:inherit;text-decoration:underline 1px var(--purb);text-underline-offset:3px}.tm[data-tip]{text-decoration-style:dotted}.tip{position:fixed;margin:0;inset:auto;width:max-content;max-width:min(300px,calc(100vw - 24px));padding:8px 12px;border:0;border-radius:8px;background:var(--fg);color:#fff;font:13px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 6px 20px rgba(20,28,40,.25)}.tip b,.tip em{display:block}.tip em{font-style:normal;color:#b9c1ca;margin-top:3px}.tm:hover{color:var(--link)}a:focus-visible,button:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #2563c9;outline-offset:2px}ul{padding-left:20px;margin:0;max-width:70ch}li{margin:5px 0}
.bx{display:block;text-decoration:none;color:inherit;text-align:center;border:1.5px solid #8a929c;background:var(--soft);border-radius:10px;padding:9px 12px}.bx b{display:block}.bx span{display:block;font-size:13px;color:var(--mut)}.purple{background:var(--pur);border-color:var(--purb)}.teal{background:#e1f5ee;border-color:#0f6e56}a.bx:hover,.ovc:hover,.big:hover{box-shadow:0 0 0 3px rgba(83,74,183,.2)}.flow{display:flex;align-items:center}.flow .bx{flex:1}.nolines{gap:12px}.ar{flex:none;width:34px;text-align:center;font-style:normal;color:var(--mut);font-size:18px}.ar::before{content:"\\2192"}.inner{border:1.5px solid var(--line);border-radius:12px;padding:10px 14px 14px;margin-top:14px}.cap{display:block;font-size:13px;color:var(--mut);margin-bottom:6px}
.cards3{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.big{display:block;border:1.5px solid var(--purb);border-radius:11px;padding:13px 15px;text-decoration:none;color:inherit}.big b{display:block;font-size:16px}.big span{color:var(--mut)}.gbar{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;background:#fff;padding:10px 0;border-bottom:1px solid var(--line)}.gbar label{font-weight:700;white-space:nowrap}#gq{font:inherit;font-weight:400;width:260px;padding:6px 11px;margin-left:6px;border:1.5px solid var(--purb);border-radius:9px;background:#fff;color:var(--fg)}.gsort{display:inline-flex}.gsort button{font:inherit;font-size:14px;padding:5px 12px;border:1.5px solid var(--fg);background:#fff;color:var(--fg);cursor:pointer}.gsort button:first-child{border-radius:8px 0 0 8px;border-right:0}.gsort button:last-child{border-radius:0 8px 8px 0}.gsort button[aria-pressed=true]{background:var(--purb);border-color:var(--purb);color:#fff}#gn{color:var(--mut);font-size:14px}.gtop{margin:10px 0 0;max-width:none}.gtop .chip{font-size:13px;padding:2px 11px;margin:2px 5px 2px 0}.gtp{scroll-margin-top:70px}.gtp h2{outline:none;margin-top:26px}.gtp dl{display:grid;grid-template-columns:1fr 1fr;gap:0 34px;margin:0}.gi{padding:9px 0;border-bottom:1px solid var(--line);scroll-margin-top:80px;break-inside:avoid}.gi dt{font-weight:700}.gi dt span{font-weight:400;color:var(--mut);font-size:13px;margin-left:4px}.gi dd{margin:1px 0 0}.gi dd a:not(.tm){font-size:13px;white-space:nowrap}.gi[hidden],.gtp[hidden],.gtop[hidden]{display:none}.gi:target{background:var(--pur)}
.ov{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-top:14px}.ovc{display:block;border:1.5px solid var(--line);border-radius:11px;padding:12px 15px;text-decoration:none;color:inherit}.ovc h3{margin:0 0 2px;font-size:17px}.ovc p{color:var(--mut);margin-bottom:8px}.tags{display:flex;flex-wrap:wrap;gap:5px}.tags span{font-size:12px;background:var(--soft);border:1px solid var(--line);border-radius:99px;padding:0 9px}
.opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:13px;margin-top:16px}.opt{border:1.5px solid var(--line);border-radius:11px;padding:12px 16px}.opt h3{margin:0 0 4px;font-size:17px}.opt p{margin-bottom:6px}.pm b{display:inline-block;min-width:44px;font-size:12px;border-radius:99px;padding:0 8px;text-align:center;margin-right:4px}.plus{background:#e2f5ec;color:#0d6a48}.minus{background:#faece7;color:#8a3324}.use{font-size:13px;color:var(--mut);margin:9px 0 0!important}.chip{display:inline-block;font-size:12px;background:var(--pur);color:var(--purt);border-radius:99px;padding:0 9px;text-decoration:none;margin:1px 0}.chip:hover{text-decoration:underline}
.pick{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;background:#fff;padding:10px 0;border-bottom:1px solid var(--line)}.pick label{font-weight:700}.pick select{font:inherit;padding:6px 10px;border:1.5px solid var(--purb);border-radius:9px;background:#fff;color:var(--fg);max-width:100%}.lg{font-size:13px;color:var(--mut)}.sw{display:inline-block;width:14px;height:14px;border-radius:4px;border:1.5px solid var(--purb);background:var(--pur);vertical-align:-2px;margin-right:6px}.sw.q{border-style:dashed;background:#fff}.tl.q{border:1.5px dashed var(--purb);background:#fff}.mk{font-style:normal}.none{color:var(--mut);font-size:13px;margin:8px 0 0}.ch{scroll-margin-top:72px}.ch h2{border:0;padding:0;margin:26px 0 2px;font-size:20px;outline:none}.ch p.q{color:var(--mut);font-size:13.5px;margin-bottom:9px;max-width:88ch}.tls{display:grid;grid-template-columns:repeat(6,1fr);gap:9px}.tl{font:inherit;color:inherit;text-align:left;border:1.5px solid var(--line);background:var(--soft);border-radius:10px;padding:10px 12px;cursor:pointer}.tl.purple{background:var(--pur);border-color:var(--purb)}.tl b{display:block;line-height:1.3}.tl span{display:block;font-size:13px;color:var(--mut);line-height:1.35;margin-top:1px}.tl:hover{box-shadow:0 0 0 3px rgba(83,74,183,.2)}
.pop{width:min(390px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:15px 18px;border:1.5px solid var(--fg);border-radius:12px;background:#fff;color:var(--fg);box-shadow:0 10px 34px rgba(20,28,40,.22);margin:auto}.pop.at{margin:0;inset:auto}.pop h3{font-size:17px;margin:0 28px 4px 0}.pop p{margin:6px 0 0}.pop .glm{color:var(--purt);font-weight:700;font-size:13px;margin:0 0 4px}.pop .x{position:absolute;right:8px;top:7px;width:30px;height:30px;border:0;background:none;font-size:22px;line-height:1;color:var(--mut);cursor:pointer}
.stack{border:1.5px solid var(--line);border-radius:10px;padding:10px 13px}.stack b{display:block;font-size:13px;margin-bottom:3px}.tiles{display:grid;gap:1.5px;margin-bottom:9px}.tiles:last-child{margin:0}.tiles i{height:22px;border-radius:2px;border:1px solid}i.l{background:#9fe1cb;border-color:#0f6e56}i.s{background:#f0997b;border-color:#993c1d}i.f{background:#85b7eb;border-color:#185fa5}i.w{background:#fac775;border-color:#854f0b}i.m{background:#f4c0d1;border-color:#993556}.tiles i.v,.k i.v,.kg i.v{background:#c8e6a0;border-color:#4d7c0f}i.p{background:#d3d1c7;border-color:#5f5e5a}i.e{background:#afa9ec;border-color:#534ab7}i.c{background:#e3b7ee;border-color:#7a2a92}i.h{background:#f3e0f8;border-color:#7a2a92}i.no{background:#fff;border-color:#b4b2a9;border-style:dashed}.k{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:8px;font-size:13px}.k i{display:inline-block;width:13px;height:13px;border:1px solid;border-radius:4px;vertical-align:-2px;margin-right:6px}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13.5px}th,td{text-align:left;padding:7px 10px 7px 0;border-bottom:1px solid var(--line);vertical-align:top}td:first-child{white-space:nowrap}th{border-bottom:2px solid var(--fg);white-space:nowrap}#q{font:inherit;width:min(380px,100%);padding:8px 12px;border:1.5px solid var(--fg);border-radius:9px;background:#fff;color:var(--fg)}
.dn{text-align:center;font-size:18px;line-height:1;color:var(--mut);margin:8px 0}.two{display:grid;grid-template-columns:1fr 180px;gap:20px}.tall{display:flex;flex-direction:column;justify-content:center}.grid{display:grid;grid-template-columns:repeat(24,1fr);gap:2.5px}.grid i{height:13px;border-radius:2px;border:1px solid #b4b2a9;background:#e6e4da}.grid i.pk{background:var(--purb);border-color:var(--purb)}.grid i.o{opacity:.13}.ctl{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:13px}.ctl button{font:inherit;padding:5px 14px;border:1.5px solid var(--fg);border-radius:8px;background:#fff;color:var(--fg);cursor:pointer}
@media(max-width:900px){body{grid-template-columns:228px 1fr}}@media(max-width:820px){body{display:block}.gbar{top:46px}.gtp dl{grid-template-columns:1fr}.gtp{scroll-margin-top:170px}.gi{scroll-margin-top:170px}.gbar label{width:100%}#gq{width:calc(100% - 110px)}aside{position:sticky;top:0;z-index:5;height:auto;max-height:100vh;padding:0;border:0;border-bottom:1px solid var(--line)}aside .ttl{display:none}summary{display:block;padding:12px 16px;font-weight:700;cursor:pointer}aside nav{padding:0 10px 14px}main{padding:22px 16px 44px}h1{font-size:27px}.flow{flex-direction:column;align-items:stretch}.ar{width:auto;line-height:1.5}.ar::before{content:"\\2193"}.cards3,.ov{grid-template-columns:1fr}.tls{grid-template-columns:1fr 1fr}.pick{top:46px}.ch{scroll-margin-top:150px}.two{grid-template-columns:1fr;gap:10px}.tiles{gap:1px}}
@media(min-width:821px) and (max-width:1150px){.tls{grid-template-columns:repeat(4,1fr)}}
@media print{aside{display:none}body{display:block}.page{display:block;break-after:page}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
'''
SRC_DIR=ROOT/'src'
read=lambda n: (SRC_DIR/n).read_text()
SJ=read('sim.js').replace('@@MODELS@@',json.dumps(MODELS,separators=(',',':'))).replace('@@FAMN@@',json.dumps(NAME))
CSS+=read('sim.css')+read('choices.css')+read('flow.css')
CJ=read('choices.js')
PJ='var PICK='+json.dumps(PICK)+';'
JS=read('site.js')
import site_pages
TRAIN=[' '.join(t[0]+' '+t[2] for g in GLOSS for t in g[2]),' '.join(v[0]+' '+' '.join(v[1]) for v in MORE.values()),' '.join(o[1]+' '+o[2]+' '+o[3] for c in CHOICES for o in c[4])]
FJ=read('flow.js').replace('@@MERGES@@',json.dumps([x for m in tokenizer.merges(*TRAIN) for x in m],separators=(',',':')))
site_pages.write(dict(zip([i for i,_ in PAGES],PAGES)),P,POPS,NAV,CSS,SJ,CJ,read('adapt.js'),FJ,JS,PJ,GLOSS)
print(len(P),'pages')
