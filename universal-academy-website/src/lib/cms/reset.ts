import { removeAllChunks } from "./documents";
import { clearKey, KEYS, type Key } from "./store";

/** Restores the seed: every collection is deleted, so the next read rebuilds it from the static content. */
export async function resetDemoData() {
  await removeAllChunks();
  for (const k of Object.keys(KEYS) as Key[]) if (k !== "activity" && k !== "enquiries") await clearKey(k);
}

