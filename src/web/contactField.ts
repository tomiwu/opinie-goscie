export function contactForSubmit(contactConsent: boolean, contact: string): string {
  return contactConsent ? contact : "";
}
