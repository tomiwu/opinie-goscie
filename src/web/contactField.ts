export function isContactDisabled(contactConsent: boolean): boolean {
  return !contactConsent;
}

export function contactForSubmit(contactConsent: boolean, contact: string): string {
  return contactConsent ? contact : "";
}
