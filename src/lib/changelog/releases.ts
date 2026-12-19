export type Release = {
  version: string;
  date: string;
  title: string;
  highlights: string[];
  reels?: { id: string; title: string }[];
};

export const RELEASES: Release[] = [
  {
    version: "0.24.0",
    date: "2026-12-19",
    title: "35 fields to explore and three new reels",
    highlights: [
      "One search on For You finds people, papers, articles and newsletters.",
      "Pick a field in Topics or scroll through a wider mix of subjects and publications.",
      "See which friends liked a post. Tap a name to open their profile.",
      "Set Quick, Standard, Deep or Auto in Settings. Reels load your preferred version when available.",
      "The playback bar now sits below the video, clear of the diagrams.",
      "Studio accepts article and paper links, PDFs and readable scans.",
    ],
    reels: [
      { id: "reading:11a6873665596be87a86049e76942949", title: "Mapping a submerged harbor" },
      { id: "reading:cefab6c75365bed42d62e3003f996cf2", title: "What replaces screens in class?" },
      { id: "reading:6602bb11663014e4d029d6f27608dc04", title: "Tracing childhood survival" },
    ],
  },
  {
    version: "0.23.0",
    date: "2026-12-18",
    title: "Search, and a tidier Profile and Settings",
    highlights: [
      "Search has its own place in the dock. Find papers and articles by title, topic or author, or switch to People to find friends.",
      "Profile is now just you and your people: your card, your activity and your friends.",
      "Settings is now just how the app works for you: your account, your feed and a short list for everything else.",
    ],
  },
  {
    version: "0.22.0",
    date: "2026-12-18",
    title: "Research trails and article reels",
    highlights: [
      "Research trail, on any post or reel, branches to related work and says why each one is connected.",
      "Branch here keeps exploring from another post, and Copy trail shares the last few steps.",
      "Studio can now make reels from articles and newsletters, with credited photos and captions built in.",
      "Studio drafts wait for review. Edit the narration and headings, rebuild, then approve to publish.",
    ],
  },
  {
    version: "0.21.0",
    date: "2026-12-16",
    title: "Read summary and Similar reels",
    highlights: [
      "Read summary, under each reel's description, opens the paper's longer summary beside the reel while it keeps playing.",
      "Similar reels starts a branch of reels on papers like the one you are watching. All reels takes you back.",
      "Reels are video only again. Seasons, the Sandbox and the listen and read versions are retired.",
      "Studio explainers are now two minute animations built around one small worked example, and they join the main Reels feed.",
    ],
  },
  {
    version: "0.20.0",
    date: "2026-12-15",
    title: "Studio runs on its own",
    highlights: [
      "Send a paper to Studio and it starts being made right away, in the cloud. No waiting for someone's computer to be on.",
      "Every Studio reel now comes as a video, an audio version and an article, in the same formal look as the seasons.",
      "Reels made from a paper link join the Sandbox feed for everyone to watch, listen or read.",
      "Reels made from an uploaded PDF stay private to you.",
    ],
  },
  {
    version: "0.19.0",
    date: "2026-12-15",
    title: "Seasons",
    highlights: [
      "The first season, How big should a model be?, follows one argument across three papers: Kaplan's scaling laws, Chinchilla's challenge, and LLaMA pushing past it.",
      "Each episode starts with a quick recall and a prediction, then you watch, listen or read, then see the answer in the paper's own words.",
      "Every link between episodes is the next paper's own sentence citing the last one, checked against the cited source.",
      "A new episode unlocks each day, or watch the next one straight away if you cannot wait.",
      "A new, more formal look for explainers, with the season, episode and chapter always in view.",
      "Every explainer now comes as a video, an audio version and an article. The older sandbox reels are retired.",
    ],
  },
  {
    version: "0.18.0",
    date: "2026-12-06",
    title: "Watch, listen or read",
    highlights: [
      "A new toggle under the speed button: watch the explainer, listen to a fast audio version, or read it as an article.",
      "Your choice is remembered, even after you close the app.",
      "Try it on Attention Is All You Need, Chinchilla and the first gravitational waves.",
      "Explainers can now show the paper's real figures, zooming in on the part being discussed.",
      "Watch, Listen and Read now sit in the Reels title bar, so they never cover the video.",
      "Articles render formulas properly, and new read-only explainers cover tariffs, sanctions on Russia, preventive trade wars, India's Emergency and how political regimes change.",
    ],
  },
  {
    version: "0.17.0",
    date: "2026-12-04",
    title: "A feed that keeps up with you",
    highlights: [
      "Open or save a paper and related work rises within the same visit, not days later.",
      "What you just read steps aside, so the top of the feed stays fresh.",
      "Posts you keep scrolling past slowly make way for new ones.",
      "Explainers move more smoothly, with a progress bar that fills as each chapter plays.",
      "Three new explainers beyond computer science: the first gravitational waves, the first image of a black hole, and how much Europe's lockdowns cut COVID-19 transmission.",
      "Windows and panels open with smoother motion.",
    ],
  },
  {
    version: "0.16.1",
    date: "2026-12-02",
    title: "Cleaner and quicker",
    highlights: [
      "Easier to read: buttons, tabs, tags and text use a clean typeface, and small text is a little bigger and darker.",
      "Smoother scrolling: liking or saving a post no longer redraws the whole feed, and posts off screen wait until you reach them.",
      "Reels use less power, since only the playing reel draws its blurred backdrop.",
      "Papers no longer show publication dates in the future.",
    ],
  },
  {
    version: "0.16.0",
    date: "2026-12-02",
    title: "Friends' portfolios and invites",
    highlights: [
      "Open a friend's profile to see their portfolio: their top interests, the papers they saved and the ones they liked.",
      "Tap one of their interests to follow it too.",
      "Only friends who follow each other can see a portfolio, and the sharing switch in Profile turns it off.",
      "Invite a friend by email from your Profile, next to Find people.",
    ],
  },
  {
    version: "0.15.0",
    date: "2026-12-02",
    title: "Studio: make a reel from any paper",
    highlights: [
      "A new Studio app in the dock. Paste a paper link, an arXiv id or a DOI, or upload a PDF.",
      "Your reel appears in Studio when it is ready, with captions, usually within 20 minutes.",
      "Your saved reels sit right below, in one place.",
      "Up to 3 reels a day. Uploaded PDFs are deleted once the reel is made.",
      "Saved and liked posts now live in Settings, so the dock has room for Studio.",
      "New desktop pictures: Blueprint, Graph Paper and Dusk, plus Shuffle, which changes the picture every 10 minutes.",
    ],
  },
  {
    version: "0.14.0",
    date: "2026-12-02",
    title: "Explainers with the real equations",
    highlights: [
      "Research Feed is now cite, with a new logo and app icon.",
      "Explainers now show each paper's exact equations, built term by term, with every symbol defined.",
      "3D surfaces plot the paper's own formulas, like the Chinchilla loss over model size and data.",
      "New: Attention Is All You Need, from the attention equation to the positional waves.",
      "Chinchilla is rebuilt in depth: the problem, the loss model, the fitted constants and Table 2.",
      "Each scene cites its equation or table, and the limits come in the authors' own words.",
    ],
  },
  {
    version: "0.13.0",
    date: "2026-12-02",
    title: "Friends, authors and the people they write with",
    highlights: [
      "Papers your friends like move up your feed, with their name on them. Turn sharing off any time in Profile.",
      "A friend's profile shows the topics they like. Tap one to follow it too.",
      "Tap any author to see their papers, video explainers and the people they write with.",
      "The feed learns which authors you keep reading, and lifts their co-authors' work too.",
      "Topics next to the ones you like now show up, so your feed can grow.",
      "Watching sideways shows the paper's details beside the reel, and stays on when you switch tabs.",
      "A zoomed window stays zoomed as you move between apps.",
      "The chatbot therapy trial and the AI as therapist survey explainers are rebuilt with moving scenes.",
    ],
  },
  {
    version: "0.12.1",
    date: "2026-12-02",
    title: "Explainers that feel like a film",
    highlights: [
      "Each chapter opens on its own title card that wipes away into the scene.",
      "A slow camera push, a soft sound on every reveal, and quiet music that drops under the voice.",
      "Every explainer ends on a card naming the paper, its authors and where it was published.",
      "A classic academic palette: navy, white and black.",
    ],
  },
  {
    version: "0.12.0",
    date: "2026-12-01",
    title: "Explainers that show how it works",
    highlights: [
      "New explainers on the Lottery Ticket Hypothesis and on how big language models should be trained.",
      "Networks that train and get pruned, a race, a balance, live charts: the ideas move instead of the text.",
      "A cleaner, more formal look in navy, black and white.",
      "Every number on screen is checked against the paper before a video is made.",
    ],
  },
  {
    version: "0.11.0",
    date: "2026-12-01",
    title: "A feed that learns what you read",
    highlights: [
      "Pick a few fields and papers you love, and the feed starts from your taste.",
      "Every post says why it is there, in one plain sentence.",
      "Use the ⋯ menu for more like this, less like this, mute a topic or follow an author.",
      "Saving, opening, sharing and watching a reel to the end all teach the feed.",
      "A few posts each page come from nearby fields, so you still find new things.",
      "See and change what the feed knows about you under Settings, Your taste. It stays in your browser.",
    ],
  },
  {
    version: "0.10.1",
    date: "2026-11-30",
    title: "Clearer welcome, tidier Settings",
    highlights: [
      "The welcome now says plainly what Research Feed does.",
      "Settings puts your library and What's new first, and desktop pictures at the bottom.",
    ],
  },
  {
    version: "0.10.0",
    date: "2026-11-30",
    title: "A proper welcome, and a home for updates",
    highlights: [
      "First-time visitors get a short introduction to what Research Feed is for.",
      "Settings now has What's new, where you can browse every update.",
    ],
  },
  {
    version: "0.9.0",
    date: "2026-11-30",
    title: "Eight new explainers, and articles join the feed",
    highlights: [
      "New videos on policing, democracy after COVID, therapy chatbots, AI and mental health, sanctions and the cost of diabetes.",
      "First article explainers, from Our World in Data.",
      "Discussions now use three clear labels: Question, Evidence and Take.",
      "Your comments has its own page, reachable from Settings and Profile.",
      "Shorter, cleaner post banners, and videos play with sound by default.",
    ],
  },
  {
    version: "0.8.0",
    date: "2026-11-30",
    title: "Faster, smoother and safer",
    highlights: [
      "The feed loads far faster on a cold start.",
      "Smooth transitions between screens and sheets that slide up.",
      "Videos remember where you paused, and Back returns you to the same reel.",
      "Discussions open with comments first. Tap the pen to write.",
      "Stronger browser security on every page.",
    ],
  },
  {
    version: "0.7.0",
    date: "2026-11-30",
    title: "Discussions",
    highlights: [
      "Every post has its own threaded discussion, with votes and sorting.",
      "Label comments, filter by label, edit or delete your own, and share a link to any comment.",
      "The username box tells you right away whether a name is free.",
    ],
  },
  {
    version: "0.6.0",
    date: "2026-11-30",
    title: "Friends and sharing",
    highlights: [
      "Pick a username, find people and follow them. Follow each other to become friends.",
      "Public profile pages with followers and following.",
      "Send any post to friends with a note. It lands in Shared with you.",
    ],
  },
  {
    version: "0.5.0",
    date: "2026-11-30",
    title: "Accounts",
    highlights: [
      "Sign in with Google or a one-time code sent by email.",
      "Your likes, saves and hidden posts now follow you to every device.",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-11-30",
    title: "Made for phones",
    highlights: [
      "Explainer videos are now vertical and fill the screen.",
      "Choose 1x, 1.5x or 2x speed, and hold any video for 2x.",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-11-29",
    title: "Narrated explainers",
    highlights: ["The Sandbox now shows narrated, animated explainer videos made by our team, with captions."],
  },
  {
    version: "0.2.0",
    date: "2026-11-27",
    title: "The Sandbox",
    highlights: ["A space to try new ways of explaining papers, with a Sandbox switch in Reels."],
  },
  {
    version: "0.1.0",
    date: "2026-11-26",
    title: "Research Feed launches",
    highlights: [
      "A feed of new research, with video explainers in Reels.",
      "Fields beyond computer science: finance, economics, politics, psychology and history.",
      "Like, save and hide posts, and a classic Mac look with changeable desktop pictures.",
    ],
  },
];

export function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
