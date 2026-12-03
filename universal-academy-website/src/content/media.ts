import registry from "./media.generated.json";

export type MediaItem = {
  src: string;
  width: number;
  height: number;
  alt: string;
  tags: string[];
};

const media = registry as Record<string, MediaItem>;

export type MediaKey = keyof typeof registry;

/** Look up a processed school photo by key (built by scripts/build-media-greenwood.py). Throws on unknown keys so typos fail loudly in dev. */
export function img(key: string): MediaItem {
  const m = media[key];
  if (!m) throw new Error(`Unknown media key: ${key}`);
  return m;
}

export function byTag(tag: string): (MediaItem & { key: string })[] {
  return Object.entries(media)
    .filter(([, m]) => m.tags.includes(tag))
    .map(([key, m]) => ({ key, ...m }));
}

export const video = {
  /** Background campus film (720p, 16:9). Greenwood's own film is not in the project yet: see README. */
  campus: "/media/video/campus-film.mp4",
  /** Vertical clip (720×1280). */
  vertical: "/media/video/achievements-vertical.mp4",
};

export const brand = {
  crest: { src: "/brand/crest.png", width: 168, height: 175 },
  lockup: { src: "/brand/logo-lockup.png", width: 697, height: 175 },
  colors: { green: "#018349", orange: "#EF6136", gold: "#D39550" },
};

export default media;
