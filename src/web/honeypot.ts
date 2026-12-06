export const HONEYPOT_FIELD_NAME = "website";

export function isHoneypotFilled(value: string): boolean {
  return value.length > 0;
}
