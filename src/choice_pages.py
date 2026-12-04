"""Longer explanations for the design-choice pages: option -> (everyday comparison, steps)."""
MORE={
"Full attention":("Like rereading the whole page before writing each word.",["The token compares what it's looking for with every earlier token.","Each earlier token gets a share. Better matches get more.","The shares are blended into one result."]),
"Sliding window attention":("Like remembering only the last few sentences.",["Only the most recent tokens are in view.","When a new token arrives, the oldest one drops out.","Stacked layers, and a few layers with full attention, help carry older information forward."]),
"Chunked attention":("Like reading one page at a time, without turning back.",["The text is cut into equal chunks.","A token sees only the earlier tokens in its own chunk.","The first token of a chunk sees only itself. Layers with full attention connect the chunks."]),
"Sparse attention":("Like using the index of a book.",["Every earlier token gets a quick, cheap score.","Only the best matches are read carefully.","All tokens stay in the KV cache, because any of them could be picked later."]),
"Linear attention":("Like one page of notes that you keep rewriting.",["The state fades a little.","The new token is written in. It replaces older details that are similar.","Later tokens read the state instead of the tokens themselves."]),
"Compressed attention":("Like reading the newest pages in full, and a summary of each older chapter.",["The most recent tokens stay as they are.","Older tokens are grouped, and each group is combined into one.","The token looks at the recent tokens and the groups. Some layers read only the best groups."]),
"State space model (SSM)":("Like a row of leaky buckets: some drain fast, and some slowly.",["The model keeps a fixed set of numbers, called the state.","Each token changes the state a little. Some numbers forget quickly, and some slowly.","The result is read from the state. There's no looking back at tokens."]),
"Multi-head attention (MHA)":("Like every student taking their own notes.",["Each head saves its own keys and values for every token.","More heads and more text both mean a bigger cache."]),
"Grouped-query attention (GQA)":("Like study groups that share one notebook.",["Heads are put into groups.","Each group shares one set of keys and values.","Every head still makes its own query."]),
"Multi-head latent attention (MLA)":("Like writing in shorthand, then expanding it when you need it.",["Each token's keys and values are compressed into a short list of numbers, called a latent.","Only the short list is saved.","When a head needs them, they're expanded again. Some models skip this by doing the math on the short list."]),
"Recurrent state":("Like one whiteboard that never gets bigger.",["There is one state per layer, always the same size.","New details are written over older ones.","For short text, it can be bigger than an ordinary KV cache. For long text, it's far smaller."]),
"Dense FFN":("Like asking everyone in the office about every question.",["The numbers are widened into a longer list.","A simple rule switches some of them on and others off.","The list is shrunk back. All of this runs for every token."]),
"Mixture of experts (MoE)":("Like a front desk that sends you to a few specialists.",["A router scores every expert for this token.","Only the best few run.","Their results are added, and higher scores count more."]),
"MoE with a shared expert":("Like specialists, plus one family doctor that everyone sees.",["The router picks a few experts, as before.","The shared expert runs for every token, without being picked.","All the results are added together."]),
"Hash routing":("Like a phone book: the same name always gives the same number.",["A fixed table says which experts handle each word.","The rest of the sentence doesn't change which experts run.","In DeepSeek-V4, the sentence can still change how much each one counts."]),
"Latent MoE":("Like giving each specialist a one-page brief instead of the whole file.",["The token's numbers are shrunk first.","The picked experts work on the smaller version, so each costs less and more can run.","The combined result is grown back to full size."]),
"Rotary embeddings (RoPE)":("Like the hands of a clock: fast and slow hands together tell the time.",["Each position turns a set of dials. Some are fast, and some are slow.","When two tokens are compared, what matters is how far apart their dials are.","That tells the model how far apart the tokens are."]),
"RoPE scaling":("Like slowing the slow hands, so the clock can cover a longer day.",["The fast dials stay almost the same, so nearby words still work well.","The slow dials turn more slowly. Some models, such as Gemma 3, slow all the dials equally.","Positions past the training length can still land in a range the model has seen. Stretching has a limit too."]),
"No positional encoding (NoPE)":("Like knowing your place in line by counting who's ahead of you.",["Nothing is added to mark position.","Each token only sees the ones before it, so later tokens see more.","Other layers, such as linear attention or Mamba layers, also keep track of order."]),
"Residual connection":("Like one notebook passed down a line of people, where each adds a line.",["Each token has one residual stream, which works like a running total.","Every layer reads it and adds its result.","Nothing is erased, so early information can reach the end."]),
"Hyper-connections":("Like four notebooks that people read, add to and copy between.",["Each token has several residual streams, usually four.","Each step reads a blend of them.","Its result is spread back over all of them, and the streams are mixed."]),
"Standard decoding":("Like writing one word, then rereading before the next.",["The whole model runs once for each token.","Nothing is drafted, so nothing is wasted."]),
"Multi-token prediction (MTP)":("Like a writer who jots down the likely next word before finishing.",["One or more small extra layers draft a few tokens ahead.","The main model verifies them in its next pass.","Right guesses are kept, plus one new token. Wrong ones are thrown away."]),
"Draft model":("Like a junior writer whose draft a senior writer checks.",["A small, fast model writes a few tokens.","The big model verifies them all in one pass.","It keeps them up to the first mistake, then adds its own token."]),
"Block drafting":("Like guessing the rest of the sentence in one go.",["A special helper drafts several tokens at once, not one after another.","The main model verifies them all in one pass.","It keeps them up to the first mistake, then adds its own token."]),
"Prompt lookup":("Like autocomplete from what's already on the page.",["It finds the same words earlier in the text.","It guesses that what followed then will follow again.","The main model verifies the draft, as with the other methods."]),
"16-bit":("Like a ruler with very fine marks.",["Each number keeps plenty of detail.","A model with 70 billion numbers takes about 140 GB."]),
"8-bit":("Like a ruler marked in millimeters.",["Each number can be one of 256 values. Often a group of numbers shares one scale, which sets how far apart they are.","It takes half the space of 16-bit."]),
"4-bit":("Like a ruler marked in centimeters.",["There are only 16 possible values.","Small groups of numbers each get their own scale, which keeps the rounding small.","It takes about a quarter of the space of 16-bit."]),
"2-bit and below":("Like a ruler with three or four marks.",["There are at most four possible values. Ternary models use just three: −1, 0 and +1, times a scale.","Models usually have to be trained for it."]),
}
# Side-by-side tables: part -> (headers, {option: cells})
SIDE={
"attention":(["What it can see","What it stores","Work per new token"],{"Full attention":["Everything","Grow with the text","Grows with the text"],"Sliding window attention":["The most recent tokens","Stop growing","Stops growing"],"Chunked attention":["Earlier tokens in the same chunk","At most one chunk","At most one chunk"],"Sparse attention":["The best matches","Grow with the text","The quick check grows, the careful reading doesn't"],"Linear attention":["A state (running summary)","Fixed size","Fixed"],"Compressed attention":["Recent tokens, plus groups of older ones","Grow slowly","Grows slowly"],"State space model (SSM)":["A state","Fixed size","Fixed"]}),
"memory":(["Who stores keys and values","Size as the text grows"],{"Multi-head attention (MHA)":["Every head","Grows fastest"],"Grouped-query attention (GQA)":["Groups of heads","Grows more slowly"],"Multi-head latent attention (MLA)":["One latent per token, shared by all heads","Grows slowly"],"Recurrent state":["One state for the layer","Never grows"]}),
"thinking":(["What runs for each token","What decides"],{"Dense FFN":["All of it","Nothing to decide"],"Mixture of experts (MoE)":["A few experts","The router"],"MoE with a shared expert":["A few experts, plus the shared one","The router, except for the shared one"],"Hash routing":["A few experts","A fixed table"],"Latent MoE":["More experts, each cheaper","The router"]}),
"position":(["How position is marked","On very long text"],{"Rotary embeddings (RoPE)":["Rotation","Slow rotations reach angles it never saw"],"RoPE scaling":["Rotation, with the slow parts slowed","Stays closer to what it saw"],"No positional encoding (NoPE)":["Not marked","Nothing to break, but it relies on other layers"]}),
"shortcuts":(["Residual streams per token","Mixing between them"],{"Residual connection":["1","None"],"Hyper-connections":["Usually 4","Yes, at every step"]}),
"guessing":(["Who drafts","Extra cost"],{"Standard decoding":["Nobody","None"],"Multi-token prediction (MTP)":["Extra layers inside the model","A little memory and time"],"Draft model":["A second, smaller model","A whole extra model"],"Block drafting":["A special helper","An extra helper"],"Prompt lookup":["A text search","Almost none"]}),
"bits":(["Possible values","A 70-billion-number model"],{"16-bit":["About 65,000","About 140 GB"],"8-bit":["256","About 70 GB"],"4-bit":["16","About 35 GB, plus a little for scales"],"2-bit and below":["4 or fewer","About 18 GB or less, plus a little for scales"]}),
}
# One control per page: part -> (kind, hint)
CTRL={"attention":"Click a token to look back from it. All the pictures change together.","memory":"Drag to change how long the text is.","thinking":"Click a sentence to see which experts its bold word uses.","position":"Drag to move along the text.","shortcuts":"Drag to go deeper into the model.","guessing":"Drag to see how far each method gets after the same number of passes.","bits":"Drag to pick a number, and see how each size stores it."}
INTRO={
"attention":"In the pictures, the token with the thick outline is looking back. Lines show where it gets its information. Thicker lines and darker tokens mean more.",
"memory":"Attention runs many times side by side. Each one is called a head, and the question is how many of them keep their own keys and values. The pictures call those K and V.",
"thinking":"The pictures use a small made-up layer. Real ones have up to hundreds of experts.",
"position":"These pictures use four dials, and a model trained on positions up to 32. Real models use many more.",
"shortcuts":"First, see why residual connections matter. Without them, each layer replaces the numbers, and the original input fades fast.",
"guessing":"Each row is one pass of the main model. Purple tokens come from the main model. Green ones are drafts that were right.",
"bits":"The marks show the values each picture can store. They're even on both sides of zero, which leaves one possible value unused. A number is rounded to the nearest mark.",
}
# Everyday names for the standard ones
PLAIN={"attention":"looking back at earlier words","memory":"notes on earlier words","thinking":"where it works on what it found","position":"word order","shortcuts":"shortcuts past each layer","guessing":"guessing ahead","bits":"how precisely numbers are stored"}


# Status of each choice on the design choice pages. Choices are "In use" unless listed. Older ones name what replaced them.
# "first" keeps an older choice first, because the others build on it.
STATUS={
"memory":{"Multi-head attention (MHA)":("older",["Grouped-query attention (GQA)","Multi-head latent attention (MLA)"],"It comes first here because the others build on it.")},
}
WHICH={'attention': "<p>You don't choose this yourself: the model's maker did. It matters when you pick a model for long texts.</p><ul><li><b>Full attention</b> reads everything, so it's the most thorough. But it gets slower, and its KV cache grows, as the text gets longer.</li><li><b>Many newer models mix kinds:</b> some layers with full attention, and others with sliding window, linear or state space. Some use sparse or compressed attention instead. That keeps long texts affordable.</li></ul>", 'memory': "<p>You don't choose this yourself: the model's maker did. But it matters when you pick a model to run.</p><ul><li><b>Long chats, little memory:</b> GQA and MLA keep the cache small, so more text fits.</li><li><b>Very long texts:</b> a recurrent state never grows, but old details fade. That's why many models mix it with normal attention.</li><li><b>MHA</b> needs the most memory. That's why most new models replaced it.</li></ul>", 'thinking': '<p>You don\'t choose this yourself: the model\'s maker did. It matters when you pick a model to run.</p><ul><li><b>An MoE</b> knows more for the same work per token, but all of its experts have to fit in memory. The <a href="#moe">Mixture of experts</a> page says more.</li><li><b>A dense model</b> is simpler, and needs less memory for the same work per token.</li></ul>', 'position': "<p>You don't choose this yourself: the model's maker did.</p><ul><li><b>Almost every model uses RoPE.</b></li><li><b>For long texts,</b> look at the model's context window. RoPE scaling is how many models reach it.</li></ul>", 'shortcuts': '<p>Nothing to choose: every model has residual connections. Hyper-connections are a newer way to give them more room.</p>', 'guessing': '<p>If you run a model yourself, check what your program supports. The answer stays the same with all of them.</p><ul><li><b>The model has MTP:</b> use it.</li><li><b>Otherwise:</b> a smaller model from the same family as a draft model, or a helper trained for that model.</li><li><b>Editing code or text you already have:</b> prompt lookup is almost free.</li></ul>', 'bits': "<ul><li><b>It fits in 16-bit, and it's fast enough:</b> use it. That's the best quality. 8-bit is half the size, and usually loses almost nothing.</li><li><b>Most people who run models at home</b> use 8-bit or 4-bit. 4-bit is about a quarter of the size, and loses a little quality.</li><li><b>Below 4-bit,</b> quality drops more, unless the model was trained for it.</li></ul><p>Test on your own tasks: some skills suffer more than others.</p>"}
PAGE_SRC={
"attention":[("Attention Is All You Need","https://arxiv.org/abs/1706.03762","introduced the attention used in these models (2017)"),
 ("Longformer paper","https://arxiv.org/abs/2004.05150","sliding window attention (2020)"),
 ("Mistral 7B paper","https://arxiv.org/abs/2310.06825","sliding window attention in a widely used model (2023)"),
 ("Llama 4 Scout settings","https://huggingface.co/unsloth/Llama-4-Scout-17B-16E-Instruct/blob/main/config.json","chunked attention, in a copy of the model's settings file"),
 ("Native Sparse Attention paper","https://arxiv.org/abs/2502.11089","sparse attention that is trained along with the model (2025)"),
 ("DeepSeek-V3.2 paper","https://arxiv.org/abs/2512.02556","sparse attention in DeepSeek's models (2025)"),
 ("Transformers are RNNs","https://arxiv.org/abs/2006.16236","linear attention (2020)"),
 ("Kimi Linear paper","https://arxiv.org/abs/2510.26692","linear attention mixed with full attention (2025)"),
 ("Hugging Face's DeepSeek-V4 overview","https://huggingface.co/blog/deepseekv4","compressed attention (2026)"),
 ("Mamba paper","https://arxiv.org/abs/2312.00752","a state space model (2023)")],
"memory":[("Attention Is All You Need","https://arxiv.org/abs/1706.03762","introduced multi-head attention (2017)"),
 ("Fast Transformer Decoding","https://arxiv.org/abs/1911.02150","introduced multi-query attention (2019)"),
 ("GQA paper","https://arxiv.org/abs/2305.13245","introduced grouped-query attention: quality close to MHA, speed close to MQA (2023)"),
 ("DeepSeek-V2 paper","https://arxiv.org/abs/2405.04434","introduced multi-head latent attention (2024)"),
 ("Transformers are RNNs","https://arxiv.org/abs/2006.16236","showed linear attention as a fixed-size state (2020)"),
 ("Mamba paper","https://arxiv.org/abs/2312.00752","a state space model with a fixed-size state (2023)")],
"thinking":[("Sparsely gated MoE paper","https://arxiv.org/abs/1701.06538","the mixture of experts in its modern form (2017)"),
 ("DeepSeekMoE paper","https://arxiv.org/abs/2401.06066","shared experts and many small experts (2024)"),
 ("Hash Layers paper","https://arxiv.org/abs/2106.04426","hash routing (2021)"),
 ("Nemotron 3 Super report","https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3-Super-Technical-Report.pdf","latent MoE (2026)"),
 ("Product-key memory paper","https://arxiv.org/abs/1907.05242","memory layers (2019)"),
 ("Memory layers at scale paper","https://arxiv.org/abs/2412.09764","memory layers in larger models (2024)"),
 ("PEER paper","https://arxiv.org/abs/2407.04153","a million tiny experts (2024)"),
 ("TEAL paper","https://arxiv.org/abs/2408.14690","activation sparsity without retraining (2024)")],
"position":[("RoFormer paper","https://arxiv.org/abs/2104.09864","introduced rotary embeddings (2021)"),
 ("YaRN paper","https://arxiv.org/abs/2309.00071","a widely used way to scale RoPE (2023)"),
 ("NoPE paper","https://arxiv.org/abs/2305.19466","models without positional encoding (2023)")],
"shortcuts":[("Deep Residual Learning","https://arxiv.org/abs/1512.03385","introduced residual connections (2015)"),
 ("Hyper-Connections paper","https://arxiv.org/abs/2409.19606","introduced hyper-connections (2024)"),
 ("Mixture of depths paper","https://arxiv.org/abs/2404.02258","tokens that skip layers (2024)")],
"guessing":[("Speculative decoding paper","https://arxiv.org/abs/2211.17192","introduced speculative decoding (2022)"),
 ("Speculative sampling paper","https://arxiv.org/abs/2302.01318","the same idea, found at the same time (2023)"),
 ("Multi-token prediction paper","https://arxiv.org/abs/2404.19737","training a model to predict several tokens (2024)"),
 ("Medusa paper","https://arxiv.org/abs/2401.10774","extra heads that draft tokens (2024)"),
 ("EAGLE paper","https://arxiv.org/abs/2401.15077","a small helper that drafts from the model's own numbers (2024)"),
 ("DFlash paper","https://arxiv.org/abs/2602.06036","drafting a whole block of tokens at once (2026)"),
 ("Prompt lookup decoding","https://github.com/apoorvumang/prompt-lookup-decoding","drafting from text that's already there"),
 ("Draft and verify paper","https://arxiv.org/abs/2309.08168","self-speculative decoding (2023)"),
 ("LayerSkip paper","https://arxiv.org/abs/2404.16710","self-speculative decoding with early exit (2024)")],
"bits":[("Mixed Precision Training","https://arxiv.org/abs/1710.03740","training with 16-bit numbers (2017)"),
 ("LLM.int8() paper","https://arxiv.org/abs/2208.07339","8-bit weights for big models (2022)"),
 ("GPTQ paper","https://arxiv.org/abs/2210.17323","4-bit weights after training (2022)"),
 ("AWQ paper","https://arxiv.org/abs/2306.00978","4-bit weights that protect the most important ones (2023)"),
 ("BitNet b1.58 paper","https://arxiv.org/abs/2402.17764","models trained with weights of -1, 0 or 1 (2024)"),
 ("Ternary Bonsai announcement","https://prismml.com/news/ternary-bonsai","released models with weights of -1, 0 or 1 (2026)")]
}
