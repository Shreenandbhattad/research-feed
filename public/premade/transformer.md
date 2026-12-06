# Attention Is All You Need

*Ashish Vaswani, Noam Shazeer, Niki Parmar et al. NeurIPS 2017.* [Read the paper](https://arxiv.org/abs/1706.03762)

> The Transformer replaces recurrence with scaled dot-product attention, reaching 28.4 BLEU on WMT 2014 English to German after 3.5 days of training.

## The problem

### One word after another

Before this paper, the strongest translation systems were recurrent networks. They read a sentence one word at a time, and each step had to wait for the one before it. That made long sentences slow to train, and made distant words hard to connect.

## The idea

### Every word looks at every word

The Transformer drops recurrence entirely. In self attention, every word scores its relevance to every other word in a single step. In the paper's own example, the word making attends straight across the sentence to more difficult.

*See Figure 3 in the paper: Encoder self-attention, layer 5 of 6.*

## The mechanism

### Scaled dot-product attention

*Vaswani et al. 2017, Eq. (1)*

The mechanism is one equation. Every word sends a query, and offers a key and a value. The output is a softmax, taken over each query times each key, scaled down, and then used to mix the values. Every pair is scored at once, with matrix products. Here Q, K and V hold the queries, keys and values, and d k is their width.

$$
\mathrm{Attention}(Q,K,V) = \mathrm{softmax}( \frac{QK^{T}}{\sqrt{d_{k}}} ) V
$$

- $\mathrm{softmax}($: scores to weights
- $\frac{QK^{T}}{\sqrt{d_{k}}}$: query-key match
- $V$: mix the values
- $Q,\ K,\ V$: queries, keys, values
- $d_{k}$: width of each key

### Why divide by the square root

*Section 3.2.1, footnote*

Why the square root? Suppose the parts of a query and a key are independent, with mean zero and variance one. Their dot product adds up d k such terms, so its variance is d k. Large scores push the softmax into regions with tiny gradients. Dividing by the square root of d k brings the variance back to one.

$$
q\cdot k = \sum_{i=1}^{d_{k}}q_{i}k_{i}
$$

$$
\mathrm{Var}(q\cdot k)=d_{k}
$$

$$
\mathrm{Var}\left(\frac{q\cdot k}{\sqrt{d_{k}}}\right)=1
$$

- $\sum_{i=1}^{d_{k}}q_{i}k_{i}$: a sum of d_k terms

### Many heads at once

*Section 3.2.2*

One attention is not enough. The model runs h of them in parallel, each on its own learned projection of the queries, keys and values. It concatenates the heads, then mixes them with one more matrix. Each head can attend to a different kind of relation. The base model uses eight heads, each sixty four wide.

$$
\mathrm{MultiHead}(Q,K,V) = \mathrm{Concat}(\mathrm{head}_{1},\ldots,\mathrm{head}_{h}) W^{O}
$$

$$
\mathrm{head}_{i}=\mathrm{Attention}(QW_{i}^{Q},KW_{i}^{K},VW_{i}^{V})
$$

- $\mathrm{Concat}(\mathrm{head}_{1},\ldots,\mathrm{head}_{h})$: h heads side by side
- $W^{O}$: mix them back

### The whole architecture

Here is the full model from the paper. On the left, the encoder: a stack of six identical layers, each with self attention and a feed forward network. On the right, the decoder, which also attends to the encoder's output.

*See Figure 1 in the paper: The Transformer, model architecture.*

## Word order

### Position as a set of waves

*Section 3.5*

Attention alone ignores word order. So each position gets a fixed signature added to its embedding. Even dimensions use a sine, odd dimensions a cosine, and the wavelength grows geometrically with the dimension, from two pi to ten thousand times two pi.

$$
PE_{(pos,2i)} = \sin(pos/10000^{2i/d_{model}})
$$

$$
PE_{(pos,2i+1)}=\cos(pos/10000^{2i/d_{model}})
$$

- $\sin(pos/10000^{2i/d_{model}})$: sine on even dimensions

### The positional code, plotted

*Section 3.5, with d_model = 512*

Plotted over position and dimension, the code becomes a surface. Low dimensions ripple quickly from one position to the next. High dimensions change slowly, across many words. The authors chose this form so the model could attend by relative position, since a fixed offset is a linear function of the code.

Plotted: `sin(pos / 10000**(2*i/512))`

*Fixed offset k: PE(pos+k) is linear in PE(pos)*

## Why it wins

### Cost and path length

*Table 1, per layer*

Why does this pay off? A self attention layer costs n squared times d, against n times d squared for a recurrent layer. That is cheaper when sentences are shorter than the representation, which is the usual case. And it needs a constant number of sequential steps, where recurrence needs n.

$$
O(n^{2}\cdot d) \quad\mathrm{vs}\quad O(n\cdot d^{2})
$$

$$
O(1)\quad\mathrm{vs}\quad O(n)
$$

- $O(n^{2}\cdot d)$: self-attention
- $O(n\cdot d^{2})$: recurrent

*Faster when sequence length n < dimension d*

## The evidence

### English to German, BLEU

*Table 2, WMT 2014*

The evidence is translation. On English to German, the strongest earlier systems scored between about twenty four and twenty six BLEU. The big Transformer scored twenty eight point four, more than two points above every previous model, ensembles included.

- GNMT + RL: **24.6**
- ConvS2S: **25.16**
- MoE: **26.03**
- ConvS2S ensemble: **26.36**
- Transformer (big): **28.4**

*Trained for 3.5 days on eight GPUs*

## The limits

### The cost of attending to everything

The cost grows with the square of the sequence length, and the authors flag it themselves. To improve computational performance for tasks involving very long sequences, self attention could be restricted to a neighborhood of size r. Their positional waves also did no better than learned positions.

> self-attention could be restricted to considering only a neighborhood of size r in the input sequence
>
> Vaswani et al. 2017, Section 4

## The takeaway

The takeaway. Attention alone, without recurrence, can model language: every word scores every other in one step, scaled so the softmax keeps its gradients. It trained faster and translated better. Its cost grows with the square of the length, a limit later work still attacks.

- Attention replaces recurrence
- softmax(QKᵀ/√d_k) V, all pairs at once
- 28.4 BLEU, 3.5 days of training

*Limit: cost grows with n squared*

---

Written from a fact-checked storyboard: every number shown was checked against the paper before publishing.
