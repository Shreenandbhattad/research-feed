# LLaMA: Open and Efficient Foundation Language Models

*Hugo Touvron, Thibaut Lavril, Gautier Izacard et al. arXiv, 2023.* [Read the paper](https://arxiv.org/abs/2302.13971)

> Smaller models trained on far more public data: LLaMA-13B outperforms GPT-3 (175B) on most benchmarks, because a smaller model trained longer is cheaper to serve.

*Episode 3 of 3: How big should a model be?*

**Previously.** Chinchilla: double the model, double the data. 70B on 1.4T tokens beat Gopher at 280B.

**Before you read.** Chinchilla's rule gives a 10B model about 200B tokens. A 7B model is trained on 1T tokens instead. What happens?

## The question

### Cheap to train, or cheap to serve?

Chinchilla answered one question: for a fixed training budget, which model size gives the lowest loss? But a model is trained once and then served to many users, and a smaller model is cheaper every time it answers. So which should you optimise, the cost of training, or the cost of serving?

### What the scaling laws leave out

The LLaMA authors put it plainly. However, this objective disregards the inference budget, which becomes critical when serving a language model at scale. A smaller model trained for longer will ultimately be cheaper at inference.

> However, this objective disregards the inference budget, which becomes critical when serving a language model at scale.
>
> Touvron et al. 2023, Section 1

## The bet

### Tokens for a small model

*Section 1*

Here is the gap. Hoffmann and colleagues recommend training a 10 billion parameter model on 200 billion tokens. LLaMA found that a 7 billion parameter model keeps improving even after one trillion tokens: a smaller model, on five times the data.

- Chinchilla advice, 10B model: **200B tokens**
- LLaMA-7B, still improving: **1T tokens**

### Still falling at the end

The training curves show it. The losses of all four models are still falling when training stops. The seven and 13 billion models end at one trillion tokens, still sloping down. The 33 and 65 billion models go on to 1.4 trillion.

*See Figure 1 in the paper: Fig. 1: training loss against training tokens.*

## The data

### Public data only

*Table 1*

And all of it is public data. 67% of the mix is filtered CommonCrawl web pages, 15% is C four, and the rest is GitHub, Wikipedia, books, ArXiv and Stack Exchange, with no proprietary or inaccessible datasets.

## The result

### Thirteen billion against GPT-3

*Abstract and Section 3*

The headline result. GPT three, with 175 billion parameters, is outperformed on most benchmarks by LLaMA 13 B, a model more than 10 times smaller, trained on public data alone.

- GPT-3 (parameters): **175B**
- LLaMA-13B (parameters): **13B**

*LLaMA-13B outperforms GPT-3 on most benchmarks*

### A broad exam benchmark (MMLU)

*Table 9, five-shot*

But not everywhere. On MMLU, a broad exam benchmark, GPT three scores 43.9% and LLaMA 65 B scores 63.4. Chinchilla reaches 67.5, and PaLM 69.3. The authors point to their limited books and academic papers, only 177 gigabytes.

- GPT-3 175B: **43.9%**
- LLaMA-65B: **63.4%**
- Chinchilla-70B: **67.5%**
- PaLM-540B: **69.3%**

*Only 177GB of books and papers*

## The cost

### Training the largest model

*Section 2, efficient implementation*

Training the largest model took approximately 21 days. The code processed about 380 tokens per second per GPU, on 2,048 A 100 GPUs, through 1.4 trillion tokens.

**21** days to train LLaMA-65B

*2048 A100 GPUs, 380 tokens/sec/GPU*

## The limits

The takeaway. If a model will be served at scale, train a smaller one for longer than the scaling laws suggest. LLaMA did it with public data only. The limits: it trails Chinchilla and PaLM on MMLU, and the authors measure biases and toxicity encoded in the models.

- Train small models for longer
- Public data only

*Limits: behind on MMLU, bias and toxicity remain*

---

Every number and quote here was checked against the cited source before publishing.
