export const SIGNALS = [
  "save",
  "open",
  "share",
  "like",
  "complete",
  "more",
  "seed",
  "view",
  "skip",
  "hide",
  "less",
  "follow_author",
  "mute_topic",
  "follow_topic",
] as const;
export type SignalType = (typeof SIGNALS)[number];

export type RecoConfig = {
  signalWeights: Record<SignalType, number>;
  profileHalfLifeDays: number;
  recencyHalfLifeDays: number;
  weights: { relevance: number; recency: number; quality: number; novelty: number };
  confidenceMass: number;
  mmrLambda: number;
  explorationEvery: number;
  explorationFirst: number;
  topicCap: number;
  topicWindow: number;
  candidates: number;
  maxTerms: number;
  maxAnchors: number;
  followBoost: number;
  authorBoost: number;
  socialBoost: number;
  friendTopicShare: number;
  topicSpread: number;
  sessionBoost: number;
  sessionHalfLifeHours: number;
  sessionWindowHours: number;
  fatigue: number;
  justSeenPenalty: number;
};

export const DEFAULT_CONFIG: RecoConfig = {
  signalWeights: {
    save: 3,
    open: 2.5,
    share: 2,
    like: 1.5,
    complete: 2,
    more: 2.5,
    seed: 4,
    view: 0.5,
    skip: -0.4,
    hide: -2,
    less: -2.5,
    follow_author: 0,
    mute_topic: 0,
    follow_topic: 3,
  },
  profileHalfLifeDays: 45,
  recencyHalfLifeDays: 30,
  weights: { relevance: 0.55, recency: 0.15, quality: 0.2, novelty: 0.1 },
  confidenceMass: 6,
  mmrLambda: 0.8,
  explorationEvery: 6,
  explorationFirst: 3,
  topicCap: 5,
  topicWindow: 8,
  candidates: 220,
  maxTerms: 300,
  maxAnchors: 15,
  followBoost: 0.45,
  authorBoost: 0.25,
  socialBoost: 0.3,
  friendTopicShare: 0.3,
  topicSpread: 0.5,
  sessionBoost: 0.45,
  sessionHalfLifeHours: 1,
  sessionWindowHours: 6,
  fatigue: 0.25,
  justSeenPenalty: 0.6,
};

export const DAY_MS = 86_400_000;

export function currentDay(): number {
  return Math.floor(Date.now() / DAY_MS);
}
