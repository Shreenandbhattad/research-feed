// A small, hand-edited layer on the existing article IDs. The article remains the
// owner of its discussion, saves and byline. URLs never contain a reader's guess.
export type Answer = {
  key: string;
  question: string;
  answer: string;
  evidence: string;
  limit: string;
};

export type Pilot = {
  id: string;
  slug: string;
  topic: "Design" | "Robotics" | "Space";
  duration: string;
  color: string;
  study: { label: string; url: string };
  start: Answer;
  call: Answer & { choices: string[]; correct: number };
  branches: Answer[];
};

export const pilots: Pilot[] = [
  {
    id: "reading:7a76077e391f5d92cd584e4eda32b0a6",
    slug: "seaweed", topic: "Design", duration: "0:38", color: "#87f9bf",
    study: { label: "Mutis et al. · ACADIA conference paper", url: "https://www.media.mit.edu/publications/electrospun-architecture-upscaling-algae-derived-nanofibers-into-tensile-membranes/" },
    start: {
      key: "start", question: "Could we build a house out of seaweed?",
      answer: "MIT made the skin of a pavilion. A robot spun algae-based fibers over aluminum ribs. The ribs hold it up.",
      evidence: "An electric field pulled a mix of alginate and another polymer into fine threads. They formed a covering that can be removed when an exhibition ends.",
      limit: "The demonstration leaves a big question open. Can a wall this light stand up to weather?",
    },
    call: {
      key: "call", question: "A robot spins a seaweed pavilion. What washes away in water?",
      choices: ["The whole structure", "Just the skin", "Neither part"], correct: 1,
      answer: "The skin dissolves. The aluminum frame stays.",
      evidence: "The team used water-soluble fibers. For a temporary exhibition that means you could strip the covering off and use the frame for the next show.",
      limit: "Water removes the covering. The experiment doesn’t show that the dissolved material can be spun again indefinitely.",
    },
    branches: [
      {
        key: "rain", question: "Would it survive a monsoon?",
        answer: "The exposed skin can dissolve in water. You wouldn’t want it as your only roof.",
        evidence: "The same property that makes the membrane easy to remove after an indoor show also makes rain a problem. The team built a pavilion on a separate metal frame.",
        limit: "We don’t have a rainfall threshold or a time to failure. A weatherproof version would need its own tests.",
      },
      {
        key: "cost", question: "Would a whole house cost less?",
        answer: "We don’t know. So far the team has measured how little material the skin needs.",
        evidence: "A square meter of covering takes about two grams of material. That leaves the aluminum ribs, robot time, energy and installation out of the calculation.",
        limit: "To compare costs, we’d need two walls that do the same job for the same number of years, with maintenance included.",
      },
    ],
  },
  {
    id: "reading:dbed6396cfc101638a5d406432dd173d",
    slug: "rover", topic: "Robotics", duration: "0:37", color: "#a9e2ff",
    study: { label: "Peterson et al. · Meridian paper on arXiv", url: "https://arxiv.org/abs/2606.06312" },
    start: {
      key: "start", question: "Can a robot find its way without GPS?",
      answer: "A rover matched tree spacing and path edges to an aerial image. A turn helped narrow down its location.",
      evidence: "The camera sees trunks and the map shows treetops. Meridian turns both views into points and lines. Matching several views along a route helps rule out similar places.",
      limit: "The rover still needs an overhead reference. A line of identical trees can leave several plausible matches.",
    },
    call: {
      key: "call", question: "Over 20 km of travel without GPS, how far off was the rover on average?",
      choices: ["25 centimeters", "25 meters", "2.5 meters"], correct: 2,
      answer: "The average error was 2.5 meters along the optimized routes. Picture the width of a parking space.",
      evidence: "Meridian compares points and lines from the ground with an overhead reference, then uses movement to narrow the possibilities.",
      limit: "An average across completed routes can hide bigger misses. It doesn’t give a maximum error or guarantee a live position.",
    },
    branches: [
      {
        key: "error", question: "Could it miss by more than 2.5 meters?",
        answer: "Yes. The 2.5 meters is an average across optimized trajectories.",
        evidence: "The paper reports that average over 20 kilometers of travel. Imagine two equally long stretches with errors of one and four meters. They also average 2.5 meters.",
        limit: "Those two stretches are an illustration. The reported average gives no guarantee about the worst turn or the live position at every instant.",
      },
      {
        key: "campus", question: "Could our club try this on campus?",
        answer: "Try the matching problem on paper first. Sketch the trees and path edges around a bend from above.",
        evidence: "Have a friend mark the gaps between trunks as they walk. Cover the starting point. How many routes fit before the turn? How many still fit after it? This isolates the geometry behind Meridian.",
        limit: "This is a proposed exercise. It leaves out the hard part of detecting landmarks from real camera images.",
      },
    ],
  },
  {
    id: "reading:0c79b8811363f30d892e5cdc28e81525",
    slug: "spin", topic: "Space", duration: "0:40", color: "#ffe076",
    study: { label: "Vavilov et al. · Rubin survey preprint", url: "https://arxiv.org/abs/2610.07584" },
    start: {
      key: "start", question: "Why doesn’t this asteroid fly apart?",
      answer: "Asteroid 491384 spins so fast that gravity alone would struggle to hold loose rubble together. Its speed hints at hidden strength.",
      evidence: "One turn takes 4.18 minutes. The usual limit for a large, loose pile is about 2.2 hours per turn. A team found 66 objects spinning faster than that limit.",
      limit: "A fast spin suggests internal strength. It can’t tell us the exact material inside.",
    },
    call: {
      key: "call", question: "How short is one day on asteroid 491384, a rock about 2.5 km across?",
      choices: ["About 4 minutes", "About 2 hours", "About 1 Earth day"], correct: 0,
      answer: "Just 4.18 minutes per turn. You could miss a whole day while making tea.",
      evidence: "A typical large rubble pile held together by gravity reaches its limit near 132 minutes per turn. This object turns about 32 times as fast.",
      limit: "The 132-minute comparison depends on density and structure. It’s an approximate threshold.",
    },
    branches: [
      {
        key: "light", question: "How do you time a distant rock?",
        answer: "Watch the light. Different faces reflect different amounts of sunlight as the rock turns.",
        evidence: "The team looked for repeating patterns in Rubin Observatory brightness measurements. A period that lines up many peaks and dips is a candidate for the rotation time.",
        limit: "A rock may show two similar faces in one turn. Sparse observations can also fit several periods, so a single dip is weak evidence.",
      },
      {
        key: "metal", question: "Does that mean it’s solid metal?",
        answer: "No. Speed is a clue to how strongly the pieces hold together. Several materials could do that.",
        evidence: "At the equator of a fast spinner, loose material needs a strong inward pull to keep moving in a circle. If gravity falls short, internal bonds could supply the extra force.",
        limit: "A single block and a collection of bonded fragments can both resist breakup. The spin measurement alone can’t distinguish them.",
      },
    ],
  },
];

export const pilotFor = (id: string) => pilots.find(p => p.id === id);
export const steps = (p: Pilot) => [p.start, p.call, ...p.branches];
export const questionPath = (p: Pilot, step: Answer = p.start) => "/q/" + p.slug + "/" + step.key;
