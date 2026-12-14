/** "Express Help <noreply@x>" -> "noreply@x"; plain addresses unchanged. */
export function fromAddressOnly(from: string | null | undefined): string {
  const raw = String(from || "").trim();
  const m = raw.match(/<([^>]+)>/);
  return (m ? m[1] : raw).trim();
}
