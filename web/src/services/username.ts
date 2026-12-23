const MIN = 2;
const MAX = 20;

/** Empty string means the name is fine. "Taken" needs the Phase 2 server. */
export function usernameError(name: string): string {
  const clean = name.trim().normalize('NFC');
  if (clean.length < MIN || clean.length > MAX) return `Use ${MIN} to ${MAX} characters.`;
  if (!/^[\p{L}\p{M}\p{N} _.'-]+$/u.test(clean)) return "Use letters, numbers, spaces and _ . ' - only.";
  return '';
}
