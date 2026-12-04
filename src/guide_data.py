"""Design choices and sources. Model facts are in models.json."""
# Design choices: id -> (menu name, question, intro, [(option, what, good, bad)])
CHOICES=[
("attention","Attention","How does the model look back at earlier words?","To write the next word, a model needs context. For example, it has to know what \"it\" refers to. Attention is how it looks back.",[
 ("Full attention","Every token (a word or part of a word) can look at every earlier one.","Sees everything.","Gets slow on long text."),
 ("Sliding window attention","Looks only at the most recent tokens, such as the last 1,024.","Fast, and memory stays small.","Can't see further back, so it's usually mixed with some full layers."),
 ("Chunked attention","Cuts the text into chunks, such as 8,192 tokens, and looks only inside the current one.","Fast, and memory stays small.","Can't see earlier chunks, so it's mixed with some full layers."),
 ("Sparse attention","Quickly scores the earlier text, then reads only the best matches, such as the top 2,048.","Handles very long text.","Can miss something that scored low."),
 ("Linear attention","Keeps a running summary, called the state, instead of looking back at everything. Kimi Delta Attention (KDA) and Gated DeltaNet are two kinds.","Speed doesn't drop as the text grows.","The state can lose details, so it's mixed with other attention."),
 ("Compressed attention","Compresses groups of earlier tokens into one, then looks at those. DeepSeek-V4 has two kinds: Compressed Sparse Attention (CSA) combines 4 tokens into one, and Heavily Compressed Attention (HCA) combines 128.","Reaches far back with little memory.","Fine details get blended together."),
 ("State space model (SSM)","Also keeps a running summary in a state, but isn't attention at all. Mamba is the best-known kind.","Fast, with a fixed amount of memory.","Harder to recall exact details.")]),
("memory","KV cache","How does it store notes about earlier words?","Attention would be slow if the model reworked the whole text at each step, so it saves each token's keys and values. This store is called the KV cache. You can think of it as notes. Long chats can make it huge. Keeping it for your next message is called prefix caching.",[
 ("Multi-head attention (MHA)","Every attention head (one \"pair of eyes\") keeps its own keys and values.","Simple.","Uses the most memory."),
 ("Grouped-query attention (GQA)","Groups of heads share one set of keys and values. With only one group, it's called multi-query attention (MQA).","Much less memory, with little loss.","Slightly less detail."),
 ("Multi-head latent attention (MLA)","Stores the keys and values in a compressed form.","A very small cache.","More math at each step."),
 ("Recurrent state","Linear attention and state space models keep one state that never grows. You can think of it as a fixed-size summary.","Memory stays the same however long the text is.","Old details fade.")]),
("thinking","Feed-forward network","Where does it work on what it found?","After attention, each layer works on the information in its feed-forward network, or FFN. It's also called an MLP. Most of a model's size is usually here.",[
 ("Dense FFN","All of it runs for every token.","Simple and predictable.","More knowledge means more work for every token."),
 ("Mixture of experts (MoE)","Many smaller FFNs, called experts. A router picks a few for each token. The <a href=\"#moe\">Mixture of experts</a> page goes deeper.","Knows a lot, but runs only a small part.","Needs a lot of memory."),
 ("MoE with a shared expert","The same, plus one shared expert that every token uses.","The shared one covers common work, so the others can specialize.","A little more work per token."),
 ("Hash routing","Each word always goes to the same experts, using a fixed table. DeepSeek-V4 does this in its first layers.","No picking needed.","Ignores what the sentence is about."),
 ("Latent MoE","Shrinks the data first, so experts are cheaper and more can run. NVIDIA calls it LatentMoE.","More experts for the same cost.","Extra shrink and grow steps.")]),
("position","Positional encoding","How does it know where each word is?","\"Dog bites man\" and \"man bites dog\" use the same words. The model needs to know their order.",[
 ("Rotary embeddings (RoPE)","Rotates each token's numbers by an amount that depends on its position.","Works well, and is used almost everywhere.","Needs help with text longer than it was trained on."),
 ("RoPE scaling","Uses RoPE, but rescales it so a model can handle longer text. YaRN is the best-known way.","Extends a trained model's reach.","May lose some accuracy."),
 ("No positional encoding (NoPE)","Some or all attention layers add nothing. Word order comes from the rest of the model.","One less thing that breaks on long text.","Relies on the other layers for word order.")]),
("shortcuts","Residual connections","How does information get past each layer?","With dozens of layers, early information could get lost. Residual connections are shortcuts that carry it along. What they carry is called the residual stream. You can think of it as a running total.",[
 ("Residual connection","Each layer adds its result to one residual stream.","Simple, and it works.","Everything shares one path."),
 ("Hyper-connections","Several residual streams, usually four, that get mixed as they go.","More room to carry information.","More work and memory per layer.")]),
("guessing","Speculative decoding","Can it write more than one token per pass?","Writing one token at a time is slow. With speculative decoding, something quickly drafts the next tokens, and the main model verifies them. Right guesses save time. Wrong ones are thrown away, so the answer stays the same.",[
 ("Standard decoding","One token per pass, with no guessing.","Simple.","Slower."),
 ("Multi-token prediction (MTP)","The model comes with one or more extra layers trained to predict further ahead.","Good guesses, no second model.","The extra layer takes memory and time."),
 ("Draft model","A small separate model drafts the next tokens.","Works without changing the big model.","You have to load a second model."),
 ("Block drafting","A special helper drafts several tokens in one go. DFlash is one example.","Several tokens from one quick draft.","Needs a helper trained for that model."),
 ("Prompt lookup","Drafts by finding the same words earlier in the text. It's also called n-gram lookup.","No extra model. Great for code.","Doesn't help with new text.")]),
("bits","Precision and quantization","How precisely is each number stored?","A model is billions of numbers. How many bits each one gets is its precision. Using fewer bits is called quantization. It makes a model smaller, and often faster.",[
 ("16-bit","Close to how most models are trained, which is called mixed precision.","Best quality.","Very large."),
 ("8-bit","Half the size of 16-bit.","Usually almost no loss.","Still large."),
 ("4-bit","About a quarter of the size of 16-bit.","Fits on smaller machines.","Some loss."),
 ("2-bit and below","Very small. Ternary Bonsai 2 is one example.","Tiny.","Needs special care to stay good.")]),
]
SRC=[("DeepSeek-V4 explainer","https://sebastianraschka.com/llm-architecture-gallery/csa-hca/"),("DeepSeek-V4 overview","https://huggingface.co/blog/deepseekv4"),("Hybrid attention","https://sebastianraschka.com/llm-architecture-gallery/hybrid-attention/"),("Qwen3-235B","https://sebastianraschka.com/llm-architecture-gallery/models/qwen3-235b-a22b/"),("Gemma 3","https://developers.googleblog.com/en/gemma-explained-whats-new-in-gemma-3"),("Mixtral paper","https://arxiv.org/pdf/2401.04088"),("gpt-oss-20b experts (from a fine-tuning paper)","https://arxiv.org/pdf/2610.26370"),("Nemotron 3","https://arxiv.org/html/2512.20856v1"),("Nemotron 3 Super","https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3-Super-Technical-Report.pdf"),("Mamba paper","https://arxiv.org/html/2312.00752")]
