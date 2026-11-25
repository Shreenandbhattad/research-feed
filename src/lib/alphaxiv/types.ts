export type { Author, VideoExplainer } from "../feed/types";

/** An alphaXiv feed list: a sort plus a time interval, e.g. Hot over 30 days. */
export type Collection = {
  sort: string;
  interval: string;
  /** Short label for the UI, e.g. "Hot" or "Most liked". */
  label: string;
};

/** A paper ID from the MCP Hot feed, before its paper page has been read. */
export type HotCandidate = {
  id: string;
  rank: number;
  url: string;
};
