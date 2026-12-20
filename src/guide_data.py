"""Design choices and sources. Model facts are in models.json."""
# Design choices: id -> (menu name, question, intro, [(option, what, good, bad)])
CHOICES=[
("attention","Attention","How does the model look back at earlier words?","To write the next word, a model needs context. For example, it has to know what \"it\" refers to. Attention is how it looks back.",[
 ("Full attention","Every token (a word or part of a word) can look at every earlier one.","Sees everything.","Gets slow on long text."),
 ("Sliding window attention","Looks only at the most recent tokens, such as the last 1,024.","Fast, and memory stays small.","Can't see further back, so it's usually mixed with some full layers."),
 ("Chunked attention","Cuts the text into chunks, such as 8,192 tokens, and looks only inside the current one.","Fast, and memory stays small.","Can't see earlier chunks, so it's mixed with some full layers."),
 ("Sparse attention","Reads only some of the earlier tokens. Many newer models pick them with a quick score, such as the top 2,048. Others use a fixed pattern.","Handles very long text.","Can miss something it didn't pick."),
 ("Linear attention","Keeps a running summary, called the state, instead of looking back at everything. Kimi Delta Attention (KDA), Gated DeltaNet and Gated DeltaProduct are three kinds.","Speed doesn't drop as the text grows.","The state can lose details, so it's mixed with other attention."),
 ("Compressed attention","Compresses groups of earlier tokens into one, then looks at those. DeepSeek-V4 has two kinds: Compressed Sparse Attention (CSA) combines 4 tokens into one, and Heavily Compressed Attention (HCA) combines 128. DeepSeek-V4.1 uses CSA with 2 tokens into one.","Reaches far back with little memory.","Fine details get blended together."),
 ("State space model (SSM)","Also keeps a running summary in a state, but isn't attention at all. Mamba is the best-known kind.","Fast, with a fixed amount of memory.","Harder to recall exact details.")]),
("memory","KV cache","How does it store notes about earlier words?","Attention would be slow if the model reworked the whole text at each step, so it saves each token's keys and values. This store is called the KV cache. You can think of it as notes. Long chats can make it huge. Keeping it for your next message is called prefix caching.",[
 ("Multi-head attention (MHA)","Every attention head (one \"pair of eyes\") keeps its own keys and values.","Simple.","Uses the most memory."),
 ("Grouped-query attention (GQA)","Groups of heads share one set of keys and values. With only one group, it's called multi-query attention (MQA).","Much less memory, with little loss.","Slightly less detail."),
 ("Multi-head latent attention (MLA)","Stores the keys and values in a compressed form.","A very small cache.","More math at each step."),
 ("Recurrent state","Linear attention and state space models keep one state that never grows. You can think of it as a fixed-size summary.","Memory stays the same however long the text is.","Old details fade."),
 ("Cross-layer KV sharing","Some layers save no keys and values of their own, or only a short window of recent ones. They read the ones an earlier layer saved. DeepSeek-V4.1 shares one cache among up to 20 layers, and Mistral Large 4 lets 9 later layers reuse layer 36's.","A much smaller cache.","Layers that share can't keep their own notes.")]),
("thinking","Feed-forward network","Where does it work on what it found?","After attention, most layers work on the information in their feed-forward network, or FFN. It's also called an MLP, short for multilayer perceptron. Most of a model's size is usually here.",[
 ("Dense FFN","All of it runs for every token.","Simple and predictable.","More knowledge means more work for every token."),
 ("Mixture of experts (MoE)","Many smaller FFNs, called experts. A router picks a few for each token. The <a href=\"#moe\">Mixture of experts</a> page goes deeper.","Knows a lot, but runs only a small part.","Needs a lot of memory."),
 ("MoE with a shared expert","The same, plus one or more shared experts that every token uses.","The shared one covers common work, so the others can specialize.","A little more work per token."),
 ("Hash routing","Each word always goes to the same experts, using a fixed table. DeepSeek-V4 does this in its first layers.","No picking needed.","Ignores what the sentence is about."),
 ("Latent MoE","Shrinks the data first, so experts are cheaper and more can run. NVIDIA calls it LatentMoE.","More experts for the same cost.","Extra shrink and grow steps."),
 ("Shortcut MoE","The router and the picked experts read the layer's input, not attention's result, so they can run at the same time as attention. Mistral 5 does this.","Experts don't wait for attention, which saves time.","The experts don't see what attention just found.")]),
("position","Positional encoding","How does it know where each word is?","\"Dog bites man\" and \"man bites dog\" use the same words. The model needs to know their order.",[
 ("Absolute position embeddings","Adds a list of numbers for each position (1st, 2nd, 3rd and so on) to each token's numbers, before the first layer. The original Transformer used fixed wave patterns. GPT-2 and BERT learned one list for each position instead.","Simple, and easy to picture.","A learned list exists only for positions seen in training, so the model can't go further. It also doesn't directly show how far apart two tokens are."),
 ("Rotary embeddings (RoPE)","Rotates each token's numbers by an amount that depends on its position.","Works well, and is used almost everywhere.","Needs help with text longer than it was trained on."),
 ("RoPE scaling","Uses RoPE, but rescales it so a model can handle longer text. YaRN is the best-known way.","Extends a trained model's reach.","May lose some accuracy."),
 ("No positional encoding (NoPE)","Some or all attention layers add nothing. The model can still work out word order, because each token can only see the tokens before it.","One less thing that breaks on long text.","Word order is less direct, so many models mix NoPE layers with RoPE layers.")]),
("shortcuts","Residual connections","How does information get past each layer?","With dozens of layers, early information could get lost. Residual connections are shortcuts that carry it along. What they carry is called the residual stream. You can think of it as a running total.",[
 ("Residual connection","Each layer adds its result to one residual stream.","Simple, and it works.","Everything shares one path."),
 ("Hyper-connections","Several residual streams, usually three or four. In most versions, they get mixed as they go.","More room to carry information.","More work and memory per layer."),
 ("Attention residuals","Every few layers, the running total is saved and a new one starts. Each layer reads a learned mix of the saved totals and the current one. Kimi K3.1 Pro saves one every 12 layers.","Early information doesn't get drowned out as the model gets deeper.","Extra memory and work to keep and mix the saved totals.")]),
("guessing","Speculative decoding","Can it write more than one token per pass?","Writing one token at a time is slow. With speculative decoding, something quickly drafts the next tokens, and the main model verifies them. Right guesses save time. Wrong ones are thrown away. With no randomness, the result is the same as without guessing. With randomness, each word keeps the same chance.",[
 ("Standard decoding","One token per pass, with no guessing.","Simple.","Slower."),
 ("Multi-token prediction (MTP)","The model comes with one or more extra layers trained to predict further ahead.","Good guesses, no second model.","The extra layer takes memory and time."),
 ("Draft model","A small separate model drafts the next tokens.","Works without changing the big model.","You have to load a second model."),
 ("Block drafting","A special helper drafts several tokens in one go. DFlash is one example. DeepSeek-V4.1 has one built in, and Meta publishes one for Muse-Glimmer 1.5.","Several tokens from one quick draft.","Needs a helper trained for that model."),
 ("Prompt lookup","Drafts by finding the same words earlier in the text. It's also called n-gram lookup.","No extra model. Great for code.","Doesn't help with new text.")]),
("bits","Precision and quantization","How precisely is each number stored?","A model is billions of numbers. How many bits each one gets is its precision. Using fewer bits is called quantization. It makes a model smaller, and often faster.",[
 ("16-bit","Close to how most models are trained, which is called mixed precision.","Best quality.","Very large."),
 ("8-bit","Half the size of 16-bit.","Usually almost no loss.","Still large."),
 ("4-bit","About a quarter of the size of 16-bit.","Fits on smaller machines.","Some loss."),
 ("2-bit and below","Very small. Ternary Bonsai is one example.","Tiny.","Needs special care to stay good.")]),
]
