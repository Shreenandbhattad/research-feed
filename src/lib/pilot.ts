import type { FeedItem } from "./feed/types";
import type { Editions } from "./editions";
import { levels, type Level } from "./depth";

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
  topic: string;
  generated?: Editions;
  art?: string;
  duration: string;
  color: string;
  study: { label: string; url: string };
  start: Answer;
  call: Answer & { choices: string[]; correct: number };
  branches: Answer[];
};

const features: Pilot[] = [
  {
    id: "reading:7a76077e391f5d92cd584e4eda32b0a6",
    slug: "seaweed",
    topic: "Design",
    duration: "0:38",
    color: "#87f9bf",
    study: {
      label: "Mutis et al. · ACADIA conference paper",
      url: "https://www.media.mit.edu/publications/electrospun-architecture-upscaling-algae-derived-nanofibers-into-tensile-membranes/",
    },
    start: {
      key: "start",
      question: "Could we build a house out of seaweed?",
      answer:
        "MIT made the skin of a pavilion. A robot spun algae-based fibers over aluminum ribs. The ribs hold it up.",
      evidence:
        "An electric field pulled a mix of alginate and another polymer into fine threads. They formed a covering that can be removed when an exhibition ends.",
      limit: "The demonstration leaves a big question open. Can a wall this light stand up to weather?",
    },
    call: {
      key: "call",
      question: "A robot spins a seaweed pavilion. What washes away in water?",
      choices: ["The whole structure", "Just the skin", "Neither part"],
      correct: 1,
      answer: "The skin dissolves. The aluminum frame stays.",
      evidence:
        "The team used water-soluble fibers. For a temporary exhibition that means you could strip the covering off and use the frame for the next show.",
      limit:
        "Water removes the covering. The experiment doesn’t show that the dissolved material can be spun again indefinitely.",
    },
    branches: [
      {
        key: "rain",
        question: "Would it survive a monsoon?",
        answer: "The exposed skin can dissolve in water. You wouldn’t want it as your only roof.",
        evidence:
          "The same property that makes the membrane easy to remove after an indoor show also makes rain a problem. The team built a pavilion on a separate metal frame.",
        limit:
          "We don’t have a rainfall threshold or a time to failure. A weatherproof version would need its own tests.",
      },
      {
        key: "cost",
        question: "Would a whole house cost less?",
        answer: "We don’t know. So far the team has measured how little material the skin needs.",
        evidence:
          "A square meter of covering takes about two grams of material. That leaves the aluminum ribs, robot time, energy and installation out of the calculation.",
        limit:
          "To compare costs, we’d need two walls that do the same job for the same number of years, with maintenance included.",
      },
    ],
  },
  {
    id: "reading:dbed6396cfc101638a5d406432dd173d",
    slug: "rover",
    topic: "Robotics",
    duration: "0:37",
    color: "#a9e2ff",
    study: { label: "Peterson et al. · Meridian paper on arXiv", url: "https://arxiv.org/abs/2606.06312" },
    start: {
      key: "start",
      question: "Can a robot find its way without GPS?",
      answer:
        "A rover matched tree spacing and path edges to an aerial image. A turn helped narrow down its location.",
      evidence:
        "The camera sees trunks and the map shows treetops. Meridian turns both views into points and lines. Matching several views along a route helps rule out similar places.",
      limit:
        "The rover still needs an overhead reference. A line of identical trees can leave several plausible matches.",
    },
    call: {
      key: "call",
      question: "Over 20 km of travel without GPS, how far off was the rover on average?",
      choices: ["25 centimeters", "25 meters", "2.5 meters"],
      correct: 2,
      answer: "The average error was 2.5 meters along the optimized routes. Picture the width of a parking space.",
      evidence:
        "Meridian compares points and lines from the ground with an overhead reference, then uses movement to narrow the possibilities.",
      limit:
        "An average across completed routes can hide bigger misses. It doesn’t give a maximum error or guarantee a live position.",
    },
    branches: [
      {
        key: "error",
        question: "Could it miss by more than 2.5 meters?",
        answer: "Yes. The 2.5 meters is an average across optimized trajectories.",
        evidence:
          "The paper reports that average over 20 kilometers of travel. Imagine two equally long stretches with errors of one and four meters. They also average 2.5 meters.",
        limit:
          "Those two stretches are an illustration. The reported average gives no guarantee about the worst turn or the live position at every instant.",
      },
      {
        key: "campus",
        question: "Could our club try this on campus?",
        answer:
          "Try the matching problem on paper first. Sketch the trees and path edges around a bend from above.",
        evidence:
          "Have a friend mark the gaps between trunks as they walk. Cover the starting point. How many routes fit before the turn? How many still fit after it? This isolates the geometry behind Meridian.",
        limit:
          "This is a proposed exercise. It leaves out the hard part of detecting landmarks from real camera images.",
      },
    ],
  },
  {
    id: "reading:0c79b8811363f30d892e5cdc28e81525",
    slug: "spin",
    topic: "Space",
    duration: "1:00",
    color: "#ffe076",
    study: { label: "Vavilov et al. · Rubin survey preprint", url: "https://arxiv.org/abs/2610.07584" },
    start: {
      key: "start",
      question: "Why doesn’t this asteroid fly apart?",
      answer:
        "A day on this asteroid lasts just 4.18 minutes. Loose rock should fly off at that speed. What’s holding it together?",
      evidence:
        "One turn takes 4.18 minutes. The usual limit for a large, loose pile is about 2.2 hours per turn. A team found 66 objects spinning faster than that limit.",
      limit: "A fast spin suggests internal strength. It can’t tell us the exact material inside.",
    },
    call: {
      key: "call",
      question: "How short is one day on asteroid 491384, a rock about 2.5 km across?",
      choices: ["About 4 minutes", "About 2 hours", "About 1 Earth day"],
      correct: 0,
      answer: "Just 4.18 minutes per turn. You could miss a whole day while making tea.",
      evidence:
        "A typical large rubble pile held together by gravity reaches its limit near 132 minutes per turn. This object turns about 32 times as fast.",
      limit: "The 132-minute comparison depends on density and structure. It’s an approximate threshold.",
    },
    branches: [
      {
        key: "light",
        question: "How do you time a distant rock?",
        answer: "Watch the light. Different faces reflect different amounts of sunlight as the rock turns.",
        evidence:
          "The team looked for repeating patterns in Rubin Observatory brightness measurements. A period that lines up many peaks and dips is a candidate for the rotation time.",
        limit:
          "A rock may show two similar faces in one turn. Sparse observations can also fit several periods, so a single dip is weak evidence.",
      },
      {
        key: "metal",
        question: "Does that mean it’s solid metal?",
        answer: "No. Speed is a clue to how strongly the pieces hold together. Several materials could do that.",
        evidence:
          "At the equator of a fast spinner, loose material needs a strong inward pull to keep moving in a circle. If gravity falls short, internal bonds could supply the extra force.",
        limit:
          "A single block and a collection of bonded fragments can both resist breakup. The spin measurement alone can’t distinguish them.",
      },
    ],
  },
];

export const pilots = [...features.slice(-1), ...features.slice(0,-1)];
export const pilotFor = (id: string) => pilots.find((p) => p.id === id);
type Edition = {
  summary: string;
  evidence: string;
  call: Pilot["call"];
  branch: Answer;
};

const editions: Record<string, Record<"quick" | "deep", Edition>> = {
  seaweed: {
    quick: {
      summary: "A robot made a thin cover from seaweed. A metal frame held it up, like the poles of a tent.",
      evidence:
        "The robot stretched tiny threads over the frame. The cover can come off after a show, so the frame can be used again.",
      call: {
        key: "quickcall",
        question: "Where would a wall that washes away be most useful?",
        choices: ["A temporary indoor show", "A garden shed in the rain"],
        correct: 0,
        answer: "An indoor show. You could wash off the cover when the show ends.",
        evidence: "Water breaks down the cover. The metal underneath stays in place.",
        limit: "The team hasn’t shown that the wall can keep a building dry.",
      },
      branch: {
        key: "example",
        question: "Is the wall made of leaves?",
        answer: "The robot uses fine threads made with a substance from seaweed.",
        evidence:
          "It’s a little like making a spiderweb. One strand is tiny, but lots of strands together can cover a large space.",
        limit: "This tells us how the cover is made. It doesn’t tell us how much weight it can hold.",
      },
    },
    deep: {
      summary:
        "Electrospinning an alginate blend onto aluminum ribs produced a membrane using about 2 g/m². The frame carries the structure.",
      evidence:
        "A high electric field stretches the polymer mixture into fibers. Depositing them directly on a curved frame lets the robot build a continuous covering without cutting panels.",
      call: {
        key: "deepcall",
        question: "What test would show if the skin is stronger in one direction?",
        choices: ["Double its thickness", "Pull matched strips cut 90° apart", "Wet one strip first"],
        correct: 1,
        answer: "Pull strips cut in perpendicular directions. Keep their width, thickness and moisture the same.",
        evidence:
          "If fibers line up, a strip pulled along them might carry more force than one pulled across them. Repeat the test at several positions to separate direction from local defects.",
        limit:
          "This is a proposed experiment. The reported mass of about 2 g/m² alone tells us nothing about directional strength.",
      },
      branch: {
        key: "method",
        question: "How would you test wet strength?",
        answer: "Compare the force needed to tear matched samples after different periods of water exposure.",
        evidence:
          "Keep thickness, width and loading rate fixed. Include dry controls. Record samples that dissolve before testing so the surviving samples don’t skew the result.",
        limit: "This is a proposed test. It wouldn’t establish how an entire pavilion handles rain and wind.",
      },
    },
  },
  rover: {
    quick: {
      summary:
        "The robot sees tree trunks. The map shows treetops. The gaps between trees help it find the same spot in both views.",
      evidence:
        "One tree is easy to mix up with another. Several trees around a bend make a pattern that’s easier to recognize.",
      call: {
        key: "quickcall",
        question: "Which would help a robot match a park to a map?",
        choices: ["The shade of one leaf", "The gaps between trees"],
        correct: 1,
        answer: "The gaps. Tree positions can line up in both views.",
        evidence:
          "The camera and the overhead picture show different parts of the trees. Their spacing gives the robot a clue.",
        limit: "Two identical rows of trees might still look alike.",
      },
      branch: {
        key: "example",
        question: "Could it work with no map?",
        answer: "This robot needs a picture from above.",
        evidence:
          "It uses that picture like a map. Without it, the ground camera has nothing to match its view to.",
        limit: "Other robots may work differently. This result is about Meridian.",
      },
    },
    deep: {
      summary:
        "Meridian aligns ground observations with aerial points and lines across a trajectory. The team reports 2.5 m mean optimized trajectory error over 20 km.",
      evidence:
        "A single observation can have multiple plausible matches. Relative motion constrains which sequence of matches fits the same path.",
      call: {
        key: "deepcall",
        question: "Does 2.5 m mean optimized error guarantee a live error below 3 m?",
        choices: ["Yes, over 20 km", "Only on straight sections", "No, neither follows"],
        correct: 2,
        answer:
          "No. A mean doesn’t bound individual errors, and an optimized path may use information unavailable at the time of a live estimate.",
        evidence:
          "Even equally weighted errors of 1 m and 4 m average 2.5 m. That example already breaks the proposed bound.",
        limit:
          "We would need time-stamped online estimates and a distribution of errors to assess live performance.",
      },
      branch: {
        key: "method",
        question: "When is location ambiguous?",
        answer:
          "If two stretches of road have identical landmark geometry, shifting the estimated path between them can preserve all the matches.",
        evidence:
          "A turn can break this symmetry if only one candidate has the right bend. Repeated identical turns could preserve it.",
        limit:
          "This is a geometric example. It doesn’t estimate the frequency of failures in the published trials.",
      },
    },
  },
  spin: {
    quick: {
      summary:
        "This asteroid spins so fast that loose stones should fly off. Something stronger than gravity may help hold it together.",
      evidence:
        "Think of water flying off a spinning umbrella. For the stones to stay together as the asteroid turns, something must keep pulling them inward.",
      call: {
        key: "quickcall",
        question: "On this asteroid, could a whole day pass while you make tea?",
        choices: ["Yes, in about four minutes", "No, it takes 24 hours"],
        correct: 0,
        answer: "Yes. The asteroid turns once in just over four minutes.",
        evidence: "A day here means one full turn. The rock is about 2.5 kilometers across.",
        limit: "Knowing how fast it turns doesn’t tell us exactly what it’s made of.",
      },
      branch: {
        key: "example",
        question: "What counts as a day in space?",
        answer: "Here, a day means the time it takes the rock to spin around once.",
        evidence:
          "Pick a mark on the rock. A full turn puts it back in the same direction against the distant stars.",
        limit: "A full trip around the Sun is a different measurement. That would be a year.",
      },
    },
    deep: {
      summary:
        "A rotation period of 4.18 minutes for the roughly 2.5 km asteroid 491384 challenges a cohesionless gravity model. The usual rubble-pile threshold is about 2.2 hours.",
      evidence:
        "The inward acceleration required at the equator is 4π²R/T². With a radius of 1,250 m and a period of 250.8 s, that’s about 0.78 m/s².",
      call: {
        key: "deepcall",
        question: "At fixed radius, how does halving the rotation period change the required inward acceleration?",
        choices: ["It doubles", "It quadruples", "It halves"],
        correct: 1,
        answer: "It quadruples. The required acceleration is inversely proportional to the square of the period.",
        evidence:
          "Substitute T/2 into 4π²R/T². That factor of four explains why a short period is such a demanding test of internal strength.",
        limit:
          "The formula describes a point rotating at a fixed radius. Inferring cohesion also needs shape and density.",
      },
      branch: {
        key: "method",
        question: "How much faster than the spin limit?",
        answer: "About 32 times the rotation rate, using the conventional 2.2-hour threshold.",
        evidence:
          "Convert both periods to minutes, then divide 132 by 4.18. At the same radius the acceleration ratio is the square of that result, about 1,000.",
        limit: "That’s a comparison at fixed radius. The actual threshold varies with density, shape and strength.",
      },
    },
  },
};

function generatedStory(meta: Pick<Pilot, "id" | "slug" | "topic" | "study" | "color">, generated: Editions, level: Level): Pilot {
  const cut = generated[level];
  const seconds = Math.round(cut.seconds);
  const prefix = level === "standard" ? "" : level;
  const answer = (q: typeof cut.branches[number], key: string) => ({
    ...q, key, evidence: cut.lines[q.ref] ?? cut.evidence, limit: cut.limit,
  });
  return {
    ...meta, generated, art: cut.poster,
    duration: Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"),
    start: { key: prefix || "start", question: cut.hook, answer: cut.summary, evidence: cut.evidence, limit: cut.limit },
    call: { ...cut.call, ...answer(cut.call, prefix + "call") },
    branches: cut.branches.map((q, i) => answer(q, level + i)),
  };
}

export function storyFor(item: FeedItem) {
  const pilot = pilotFor(item.id);
  if (pilot || !item.editions || !item.editionId || !/^[a-zA-Z0-9-]{1,80}$/.test(item.editionId)) return pilot;
  return generatedStory({
    id: item.id, slug: "studio-" + item.editionId, color: "#a7dcff",
    topic: item.topics[0] || item.publisher || "Research",
    study: { url: item.canonicalUrl, label: item.title }
  }, item.editions, "standard");
}

export function withLevel(pilot: Pilot, level: Level): Pilot {
  if (pilot.generated) return generatedStory(pilot, pilot.generated, level);
  if (level === "standard") return pilot;
  const edition = editions[pilot.slug]![level];
  return {
    ...pilot,
    duration: pilot.slug === "spin" ? (level === "quick" ? "0:36" : "1:01") : pilot.duration,
    start: { ...pilot.start, key: level, answer: edition.summary, evidence: edition.evidence,
      question: pilot.slug === "spin" ? (level === "quick" ? "A whole day while you make tea?" : "When does gravity fall short?") : pilot.start.question },
    call: edition.call,
    branches: [edition.branch, pilot.branches[level === "quick" ? 0 : 1]!],
  };
}

export function stepLevel(step: string): Level {
  if (["quick", "quickcall", "quick0", "quick1", "example"].includes(step)) return "quick";
  if (["deep", "deepcall", "deep0", "deep1", "method"].includes(step)) return "deep";
  return "standard";
}

export function steps(pilot: Pilot) {
  const answers = levels.flatMap((level) => {
    const p = withLevel(pilot, level);
    return [p.start, p.call, ...p.branches];
  });
  return [...new Map(answers.map((q) => [q.key, q])).values()];
}
export const questionPath = (p: Pilot, step: Answer = p.start) => "/q/" + p.slug + "/" + step.key;
