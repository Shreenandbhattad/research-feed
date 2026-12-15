# Training Compute-Optimal Large Language Models

*Jordan Hoffmann, Sebastian Borgeaud, Arthur Mensch et al. NeurIPS 2022.* [Read the paper](https://arxiv.org/abs/2203.15556)

> For a fixed compute budget, model size and training data should grow in equal proportion. A 70 billion parameter model trained on 1.4 trillion tokens beat a model four times its size.

*Episode 2 of 3: How big should a model be?*

**Previously.** Kaplan et al.: optimal model size grows as compute to the power 0.73. Spend it on the model.

**Before you read.** A new team re-measures with over 400 models. When you double the model size, what should happen to the training data?

## The question

### Bigger model, or more data?

You have a fixed amount of computing power to train a language model. Do you spend it on a bigger model, or on more training data? Most labs chose size, and trained on about 300 billion tokens.

## The method

### Over 400 models, three estimates

To estimate it, the authors trained over 400 language models, from 70 million to over 16 billion parameters, on five to 500 billion tokens. They read the answer off in three ways: the minimum over training curves, isoFLOP profiles, and a fitted model of the loss.

## The model

### A model of the loss

*Eq. (2), after a classical risk decomposition*

The third method writes the loss as three parts. E is the irreducible loss, the entropy of natural text. The second term is how far a model with only N parameters falls short. The third term is the cost of training on only D tokens, short of convergence. The exponents alpha and beta set how fast each gap closes.

$$
\hat{L}(N,D) = E + \frac{A}{N^{\alpha}} + \frac{B}{D^{\beta}}
$$

- $E$: entropy of natural text
- $\frac{A}{N^{\alpha}}$: finite model
- $\frac{B}{D^{\beta}}$: finite data
- $\alpha,\ \beta$: how fast each gap closes

### Fitted to the training runs

*Appendix D.2, Eq. (10)*

Fitted to the training runs, the floor E is 1.69. The model term shrinks with N to the power 0.34, and the data term with D to the power 0.28. Both exponents are below one half.

$$
\hat{L}(N,D) = 1.69 + \frac{406.4}{N^{0.34}} + \frac{410.7}{D^{0.28}}
$$

- $1.69$: the floor
- $\frac{406.4}{N^{0.34}}$: model term
- $\frac{410.7}{D^{0.28}}$: data term

*Both exponents are below one half*

## The landscape

### The fitted loss surface

*Eq. (10), plotted over N and D*

Plotted over model size and training tokens, the fitted loss is a surface that falls in both directions. For every compute budget there is a lowest point, and joining them traces the compute optimal frontier. Gopher sits far from it. Chinchilla, with a quarter of the parameters and more data, sits much closer, at a lower loss.

Plotted: `1.69 + 406.4/N**0.34 + 410.7/D**0.28`

## The rule

### How to split a budget

*Eq. (4)*

Minimising the fitted loss under the budget gives a closed form. The optimal model size grows as compute to the power a, and the optimal number of tokens as compute to the power b. Both exponents come straight from the fit: a is beta over alpha plus beta, about 0.46, and b is about 0.54.

$$
N_{opt}\propto C^{a} ,\quad D_{opt}\propto C^{b}
$$

$$
a=\frac{\beta}{\alpha+\beta}\approx 0.46,\quad b=\frac{\alpha}{\alpha+\beta}\approx 0.54
$$

- $N_{opt}\propto C^{a}$: model size
- $D_{opt}\propto C^{b}$: training tokens

### Exponent a, by method (Table 2)

All three methods agree. The exponent a comes out at 0.50, 0.49, and 0.46. Earlier work by Kaplan and colleagues found 0.73, which says to grow the model much faster than the data.

- 1. Training curves: **0.50**
- 2. IsoFLOP profiles: **0.49**
- 3. Parametric fit: **0.46**
- Kaplan et al. (2020): **0.73**

### Two forecasts, one chart

The paper's first figure shows the disagreement. The dashed line is the Kaplan projection, where model size climbs steeply with compute. The three new estimates rise far more slowly. At Gopher's budget, they point to a model of about 70 billion parameters, not 280.

*See Figure 1 in the paper: Fig. 1: optimal parameters against training FLOPs.*

## The test

### Same compute, a quarter of the size

To test it, they used the same compute as their own model Gopher, with 280 billion parameters. Chinchilla had just 70 billion, but read four times more data, 1.4 trillion tokens.

- Gopher (parameters): **280B**
- Chinchilla (parameters): **70B**

*Chinchilla read 4 times more data: 1.4T tokens*

## The result

### A broad exam benchmark (MMLU)

*Table 6, 5-shot accuracy over 57 tasks*

On a broad exam benchmark, the smaller model scored 67.6%. That beat what experts had forecast for 2023, and it was 7.6 points above Gopher, at a quarter of the size.

- Chinchilla: **67.6%**

*7.6 points above Gopher, at a quarter of the size*

## The limits

### What the authors caution

The authors are candid about the limits. Due to the cost of training large models, they had only two comparable runs at large scale. They also assume a power law, though the data bends at high compute, and every run saw less than one epoch of data.

> Due to the cost of training large models, we only have two comparable training runs at large scale
>
> Hoffmann et al. 2022, Section 5

## The takeaway

The takeaway. Under a fixed budget, grow parameters and training tokens in equal proportion. A fitted loss model makes that rule precise, and a smaller model fed more data beat one four times its size. The rule rests on few large runs, and on a power law that may bend.

- Scale parameters and tokens equally
- Loss = floor + model gap + data gap
- 70B on more data beat 280B

*Limits: two large runs, and a power law that may bend*

---

### Next episode: LLaMA: Open and Efficient Foundation Language Models

> For instance, although Hoffmann et al. (2022) recommends training a 10B model on 200B tokens, we find that the performance of a 7B model continues to improve even after 1T tokens.
>
> Touvron et al., arXiv 2023, 1 Introduction

*Checked against the cited source.*

---

Every number and quote here was checked against the cited source before publishing.
