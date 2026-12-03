import variants from "./slots.json";

export type SlotId = keyof typeof variants;
export type SlotStyle = keyof (typeof variants)[SlotId];
export const SLOT_STYLE: SlotStyle = "realistic";

const storageKey = "ghs-image-style";
let visitStyle: SlotStyle = SLOT_STYLE;

function isStyle(value: string | null): value is SlotStyle {
  return value === "illustrated" || value === "realistic";
}

export function preferredSlotStyle(): SlotStyle {
  if (typeof window === "undefined") return SLOT_STYLE;
  const override = new URLSearchParams(window.location.search).get("img");
  if (isStyle(override)) return override;
  try {
    const stored = window.sessionStorage.getItem(storageKey);
    if (isStyle(stored)) return stored;
  } catch {
    // Storage can be unavailable in a restricted browsing context.
  }
  return visitStyle;
}

export function rememberSlotStyle(override: string | null) {
  if (!isStyle(override)) return;
  visitStyle = override;
  try {
    window.sessionStorage.setItem(storageKey, override);
  } catch {
    // Client-side navigation still retains the in-memory choice.
  }
  window.dispatchEvent(new Event(storageKey));
}

export function subscribeToSlotStyle(listener: () => void) {
  window.addEventListener(storageKey, listener);
  return () => window.removeEventListener(storageKey, listener);
}

export function slotImg(id: SlotId, style = preferredSlotStyle()) {
  return variants[id][style];
}
