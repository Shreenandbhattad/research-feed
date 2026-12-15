# Scaling Laws for Neural Language Models

*Jared Kaplan, Sam McCandlish, Tom Henighan et al. arXiv, 2020.* [Read the paper](https://arxiv.org/abs/2001.08361)

> Language model loss falls as a smooth power law in model size, data and compute, and the authors advise spending extra compute mostly on bigger models.

*Episode 1 of 3: How big should a model be?*

**Before you read.** You get much more compute to train a language model. Where should most of it go?

## The question

### Loss falls in straight lines

How should you grow a language model? Kaplan and colleagues trained Transformers from 768 to 1.5 billion parameters, and plotted the test loss on log scales. Loss falls with compute, with dataset size, and with parameters, each in a straight line, with some trends spanning more than seven orders of magnitude.

*See Figure 1 in the paper: Fig. 1: test loss against compute, data and parameters.*

## The laws

### Loss as a power of size

*Kaplan et al. 2020, Eq. (1.1)*

The first law is about size. For models trained to convergence on enough data, the loss is a power law in N, the number of non embedding parameters. N c is a fitted scale, and the exponent alpha N is about 0.076. Small, but the line holds across six orders of magnitude in size.

$$
L(N) = \left(N_{\mathrm{c}}/N\right)^{\alpha_{N}}
$$

- $\left(N_{\mathrm{c}}/N\right)^{\alpha_{N}}$: a power law in size
- $N_{\mathrm{c}}$: fitted scale, 8.8 x 10^13
- $\alpha_{N}$: exponent, about 0.076

### Data and compute follow too

*Eqs. (1.2) and (1.3)*

Data and compute obey the same form. With early stopping on a limited dataset, the loss falls with tokens D, with exponent 0.095. With an optimally sized model, it falls with minimum compute, with exponent 0.050. These hold across eight orders of magnitude in compute.

$$
L(D) = \left(D_{\mathrm{c}}/D\right)^{\alpha_{D}}
$$

$$
L(C_{\mathrm{min}})=\left(C_{\mathrm{c}}^{\mathrm{min}}/C_{\mathrm{min}}\right)^{\alpha_{C}^{\mathrm{min}}}
$$

- $\left(D_{\mathrm{c}}/D\right)^{\alpha_{D}}$: data law, exponent 0.095

*Eight orders of magnitude in compute*

## Size and data

### Size and data together

*Eq. (1.5)*

One equation combines the two laws. The first term is the penalty for a finite model, and the second is the penalty for finite data. Whichever is larger sets the loss. It implies that data should grow more slowly than size: D in proportion to N to the power 0.74.

$$
L(N,D) = [\left(\frac{N_{c}}{N}\right)^{\alpha_{N}/\alpha_{D}} + \frac{D_{c}}{D} ]^{\alpha_{D}}
$$

$$
D\propto N^{0.74}
$$

- $[\left(\frac{N_{c}}{N}\right)^{\alpha_{N}/\alpha_{D}}$: finite model
- $\frac{D_{c}}{D}$: finite data

### The loss over size and data

*Eq. (1.5), plotted over N and D*

Plotted over parameters and tokens, the fitted loss falls in both directions. Hold the data fixed and keep growing the model, and the surface flattens out, because the model starts to overfit. Grow both in tandem, and the loss keeps falling.

Plotted: `((8.8e13/N)**(0.076/0.095) + 5.4e13/D)**0.095`

*Scale N and D in tandem*

## The advice

### Where should compute go?

*Section 1.2 and Eq. (6.1)*

Now the key question. Given more compute, where should it go? Fitting the compute efficient runs, the optimal model size grows as compute to the power 0.73. Batch size grows as the power 0.24, and the number of serial steps barely moves, at 0.03.

$$
N\propto C_{\mathrm{min}}^{0.73}
$$

$$
B\propto C_{\mathrm{min}}^{0.24},\quad S\propto C_{\mathrm{min}}^{0.03}
$$

- $N\propto C_{\mathrm{min}}^{0.73}$: model size

### A billion times the compute

The paper draws it for a billion fold increase in compute. More than a million times of it goes into model size. About a hundred times goes into larger batches. Fewer than 10 times goes into more serial steps. Data requirements grow relatively slowly.

*See Figure 3 in the paper: Fig. 3: where a billion-fold increase in compute goes.*

### The recommendation

In the authors' words. Larger models are significantly more sample efficient, such that optimally compute efficient training involves training very large models on a relatively modest amount of data, and stopping significantly before convergence.

> Larger models are significantly more sample-efficient, such that optimally compute-efficient training involves training very large models on a relatively modest amount of data and stopping significantly before convergence.
>
> Kaplan et al. 2020, abstract

## The limits

The takeaway. Loss follows smooth power laws in size, data and compute, and extra compute should go mostly into bigger models. The authors flag the limits: there is no solid theory behind these laws, and the trends must eventually level off. Another team would soon put this advice to the test.

- Loss is a power law in N, D and C
- Spend compute on model size

*Limits: no solid theory, trends must level off*

---

### Next episode: Training Compute-Optimal Large Language Models

> Our approach leads to considerably different results than that of Kaplan et al. (2020).
>
> Hoffmann et al., NeurIPS 2022, 1 Introduction

*Checked against the cited source.*

---

Every number and quote here was checked against the cited source before publishing.
