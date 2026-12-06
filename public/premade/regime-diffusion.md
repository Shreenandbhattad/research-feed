# Unraveling 20th-Century Political Regime Dynamics Using the Physics of Diffusion

*Paula Pirker-Díaz, Matthew C. Wilson, Sönke Beier and Karoline Wiesner. arXiv preprint, 2024.* [Read the paper](https://arxiv.org/abs/2411.11484)

> Treat countries as particles moving through a space of political freedoms, and a pattern appears: democracies move slowly, autocracies near collapse move fast, and the regimes in between are the most unstable.

## The question

### How do regimes change?

Scholars broadly agree on what democracy and autocracy are, but the regimes in between, and the moves between them, are far less clear. This paper borrows a tool from statistical physics to measure how fast countries change.

## The method

### A map of regimes, then a law of motion

Using expert data from the V-Dem project from 1900 to 2021, the authors apply a **diffusion map**, which finds a low-dimensional curved surface on which all electoral regimes move. It starts from a similarity between country-years $x_i$ and $x_j$:

$$
k(x_{i},x_{j})=exp\left(-\frac{\lVert x_{i}-x_{j}\rVert^{2}}{\epsilon}\right)
$$

Then they measure motion on that map with the diffusion law from physics:

$$
\langle x^{2}(t)\rangle\simeq K_{\alpha}t^{\alpha}
$$

- $\langle x^{2}(t)\rangle$: how far a country typically moves in time $t$
- $\alpha$: below one is slow, **sub-diffusive** spreading; above one is fast, **super-diffusive** spreading

## The findings

- **Democracies are sub-diffusive.** They change slowly, like particles moving through a crowded medium.
- **Autocracies near collapse are super-diffusive.** They change fast.
- **In-between regimes are distinct and less stable** than either.
- **Motion signals conflict risk.** Countries in armed conflict mostly move as random walkers or super-diffusive particles, linking a country's dynamics to its propensity for civil war.

## The limits

The study grossly simplifies a complex system, the authors note: it treats countries as independent, ignoring trade, geography, alliances and conflict between them. And V-Dem rests on expert judgement, not a physical instrument.

---

Written from the paper's text: every number shown was checked against it.
