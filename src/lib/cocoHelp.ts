/**
 * CoCo help page (/coco/survey): builds the single help message from the
 * CoCo admin Survey fields "Contact phone" and "Contact email".
 * Pure functions, also imported by the node tests.
 */

export type HelpPart =
  | { kind: "text"; text: string }
  | { kind: "phone"; text: string; href: string }
  | { kind: "email"; text: string; href: string };

/** Placeholder shipped as the default phone; never shown to customers. */
const PLACEHOLDER_PHONE = /^x+$/i;

export function cleanPhone(value: unknown): string {
  const s = String(value ?? "").trim();
  if (!s || PLACEHOLDER_PHONE.test(s.replace(/\s/g, ""))) return "";
  return /\d/.test(s) ? s : "";
}

export function cleanEmail(value: unknown): string {
  const s = String(value ?? "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : "";
}

/** tel: href with digits only (keeps a leading + for international numbers). */
export function telHref(phone: string): string {
  const s = String(phone || "").trim();
  const digits = s.replace(/\D/g, "");
  return "tel:" + (s.startsWith("+") ? "+" : "") + digits;
}

/** Display spacing: 1800/1300 numbers as "1800 656 055", mobiles as "0412 345 678". */
export function formatPhoneDisplay(phone: string): string {
  const s = String(phone || "").trim();
  const digits = s.replace(/\D/g, "");
  if (s.startsWith("+")) return s;
  if (/^1[38]00\d{6}$/.test(digits)) return digits.slice(0, 4) + " " + digits.slice(4, 7) + " " + digits.slice(7);
  if (/^04\d{8}$/.test(digits)) return digits.slice(0, 4) + " " + digits.slice(4, 7) + " " + digits.slice(7);
  if (/^0[2378]\d{8}$/.test(digits)) return digits.slice(0, 2) + " " + digits.slice(2, 6) + " " + digits.slice(6);
  return s;
}

export function buildHelpParts(phoneRaw: unknown, emailRaw: unknown): HelpPart[] {
  const phone = cleanPhone(phoneRaw);
  const email = cleanEmail(emailRaw);
  const parts: HelpPart[] = [];
  if (phone && email) {
    parts.push({ kind: "text", text: "Need help? Call us on " });
    parts.push({ kind: "phone", text: formatPhoneDisplay(phone), href: telHref(phone) });
    parts.push({ kind: "text", text: " or email " });
    parts.push({ kind: "email", text: email, href: "mailto:" + email });
    parts.push({ kind: "text", text: "." });
  } else if (phone) {
    parts.push({ kind: "text", text: "Need help? Call us on " });
    parts.push({ kind: "phone", text: formatPhoneDisplay(phone), href: telHref(phone) });
    parts.push({ kind: "text", text: "." });
  } else if (email) {
    parts.push({ kind: "text", text: "Need help? Email " });
    parts.push({ kind: "email", text: email, href: "mailto:" + email });
    parts.push({ kind: "text", text: "." });
  } else {
    parts.push({ kind: "text", text: "Need help? Please contact your Shell Express site team." });
  }
  return parts;
}

/**
 * Pick the Survey contact fields from the public-config response.
 * Uses survey.surveyPhone / survey.surveyEmail (raw Survey config values), never the
 * Settings-overridden survey.phoneNumber / survey.contactEmail.
 */
export function surveyContactFromConfig(data: unknown): { phone: string; email: string } {
  const survey = (data as { survey?: Record<string, unknown> } | null)?.survey || {};
  return {
    phone: typeof survey.surveyPhone === "string" ? survey.surveyPhone : "",
    email: typeof survey.surveyEmail === "string" ? survey.surveyEmail : "",
  };
}
