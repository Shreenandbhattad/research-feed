# The Legacy of Authoritarianism in a Democracy

*Pramod Kumar Sur. arXiv preprint, 2022.* [Read the paper](https://arxiv.org/abs/2202.03682)

> India's emergency rule of 1975 to 1977 cost the ruling Congress party about four percentage points of vote share, cut its candidates' chance of winning by up to 28 points, and left lasting distrust of politicians.

## The question

### What does a spell of authoritarian rule do to a democracy?

Between 1975 and 1977, Prime Minister Indira Gandhi of the Indian National Congress (INC) ruled India under a state of emergency, suspending civil liberties. It was the first brush with authoritarian rule since independence in 1947. In January 1977 she unexpectedly called an election. That unexpected timing makes the episode a natural experiment.

## The method

### Comparing votes before and after, where the rule bit hardest

The paper compares INC results before and after the emergency, using difference-in-differences, triple differences, an event study and a regression discontinuity. The second layer of variation is the **forced sterilization** policy, a hallmark of the period, measured by excess sterilizations in each state:

$$
Y_{icspt}=\beta\,Post_{t}\ast INC_{p}\ast S_{s}+\gamma_{t}+\delta\gamma_{p}+\gamma_{c}+\gamma_{s}+\mu^{\prime}Interactions+\epsilon_{icspt}
$$

- $Post_t$: elections after the emergency
- $INC_p$: candidates of the Congress party
- $S_s$: how intense sterilizations were in state $s$
- $\beta$: the effect being measured

## The findings

- **Congress lost ground.** The emergency accounts for about a **four-percentage-point** decline in the INC's vote share in later Lok Sabha elections.
- **It won far less often.** The rule can explain as much as a **28-percentage-point** drop in INC candidates' probability of winning.
- **Not because people stayed home.** Turnout did not fall. Instead, many more opposition candidates ran, suggesting new parties formed.
- **The scar lasts.** Households in states hit hardest by the sterilization drive show lower confidence in politicians today.

### Beyond India

The author points to parallels with democracies facing backsliding today, from Peru under Fujimori to Turkey and Hungary.

## The limits

How far a single historical episode generalizes to other countries remains an open question, which the paper itself raises.

---

Written from the paper's text: every number shown was checked against it.
