import { school } from "@/content/school";

/**
 * One place for the contact links used by the r2 modules.
 * WhatsApp: the school has not confirmed a WhatsApp number, so wa.me uses the main mobile (school.phones[0]).
 * TO-CONFIRM: replace `whatsappDigits` once the school gives its WhatsApp Business number.
 */
export const phoneDisplay = school.phones[0];
export const phoneDigits = `91${school.phones[0].replace(/\D/g, "").slice(-10)}`;
export const telHref = `tel:+${phoneDigits}`;
export const whatsappDigits = phoneDigits;
export const whatsappConfirmed = false;

export const waHref = (text?: string) => `https://wa.me/${whatsappDigits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
