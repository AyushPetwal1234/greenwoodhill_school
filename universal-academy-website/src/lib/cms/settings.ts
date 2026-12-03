/** Site settings: the credential values on the site header and the contact basics, each with a "confirmed by school" flag. */
import { credentials, type Credential } from "@/content/r2/credentials";
import { school } from "@/content/school";
import type { CredentialOverride, Settings } from "./types";
import { nowIso, read, update } from "./store";
import { Invalid, bool, text } from "./validate";

const seed = (): Settings => ({ credentials: {}, contact: {} as Settings["contact"], updatedAt: "" });

export const CONTACT_FIELDS = [
  {
    id: "timings",
    label: "School and office timings",
    seed: `School: summer ${school.timings.summer.hours}, winter ${school.timings.winter.hours}. Office ${school.officeHours.value}`,
    seedStatus: "to-confirm" as const,
    hint: "School hours are from the school's site; office hours are from public listings. Shown beside the phone number once confirmed.",
  },
  { id: "phone", label: "Main phone number", seed: school.phones[0], seedStatus: "real" as const, hint: "Used for call buttons." },
  { id: "whatsapp", label: "WhatsApp number", seed: school.phones[0], seedStatus: "to-confirm" as const, hint: "The school has not confirmed a WhatsApp Business number yet." },
] as const;
type ContactId = (typeof CONTACT_FIELDS)[number]["id"];

export const getSettings = () => read("settings", seed);

export type SettingRow = { id: string; group: "credential" | "contact"; label: string; value: string; note: string; confirmed: boolean; edited: boolean; seedValue: string; seedNote: string; hint?: string; updatedAt: string };

export async function settingRows(): Promise<SettingRow[]> {
  const s = await getSettings();
  const cred: SettingRow[] = credentials.map((c) => {
    const o = s.credentials[c.id];
    return { id: c.id, group: "credential", label: c.label, value: o?.value ?? c.value, note: o?.note ?? c.note ?? "", confirmed: o ? !!o.confirmed : c.status === "real", edited: !!o, seedValue: c.value, seedNote: c.note ?? "", updatedAt: o?.updatedAt ?? "" };
  });
  const con: SettingRow[] = CONTACT_FIELDS.map((f) => {
    const o = (s.contact ?? {})[f.id as ContactId];
    return { id: f.id, group: "contact", label: f.label, value: o?.value ?? f.seed, note: "", confirmed: o ? !!o.confirmed : f.seedStatus === "real", edited: !!o, seedValue: f.seed, seedNote: "", hint: f.hint, updatedAt: o?.updatedAt ?? "" };
  });
  return [...cred, ...con];
}

export async function liveCredentials(): Promise<Credential[]> {
  const s = await getSettings();
  return credentials.map((c) => {
    const o = s.credentials[c.id];
    if (!o) return c;
    return { ...c, value: o.value ?? c.value, note: o.note ?? c.note, status: o.confirmed ? "real" : "to-confirm" };
  });
}

export async function saveSetting(group: string, id: string, b: Record<string, unknown>, by: string) {
  const o: CredentialOverride = { value: text(b.value, "Value", { min: 1, max: 80 }), note: text(b.note, "Note", { max: 120 }), confirmed: bool(b.confirmed), updatedAt: nowIso(), by };
  if (group === "credential") {
    if (!credentials.some((c) => c.id === id)) throw new Invalid("Unknown setting");
    await update("settings", seed, (s) => ({ ...s, credentials: { ...s.credentials, [id]: o }, updatedAt: o.updatedAt }));
  } else if (group === "contact") {
    if (!CONTACT_FIELDS.some((f) => f.id === id)) throw new Invalid("Unknown setting");
    if ((id === "phone" || id === "whatsapp") && !/^[+\d][\d\s()-]{6,20}$/.test(o.value!)) throw new Invalid("Enter a phone number, digits only", "value");
    await update("settings", seed, (s) => ({ ...s, contact: { ...(s.contact ?? {}), [id]: o }, updatedAt: o.updatedAt }));
  } else throw new Invalid("Unknown setting");
  return o;
}
