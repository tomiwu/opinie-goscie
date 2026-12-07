import type { DatabaseSync } from "node:sqlite";
import type { Answer } from "../shared/answer.js";

export type UpdatePatch = {
  publicChoice?: Answer["publicChoice"];
  contact?: string;
  contactConsent?: boolean;
};

export function computeUpdatePatch(existing: Answer, incoming: Answer): UpdatePatch {
  const patch: UpdatePatch = {};
  mergePublicChoice(patch, existing.publicChoice, incoming.publicChoice);
  mergeContact(patch, existing, incoming);
  return patch;
}

function mergePublicChoice(
  patch: UpdatePatch,
  current: Answer["publicChoice"],
  incoming: Answer["publicChoice"],
): void {
  if (incoming === null) return;
  if (incoming === current) return;
  patch.publicChoice = incoming;
}

function mergeContact(patch: UpdatePatch, existing: Answer, incoming: Answer): void {
  if (incoming.contact.length === 0) return;
  if (
    incoming.contact === existing.contact &&
    incoming.contactConsent === existing.contactConsent
  ) {
    return;
  }
  patch.contact = incoming.contact;
  patch.contactConsent = incoming.contactConsent;
}

export function patchIsEmpty(patch: UpdatePatch): boolean {
  return Object.keys(patch).length === 0;
}

export function applyUpdatePatch(db: DatabaseSync, id: string, patch: UpdatePatch): void {
  if (patch.publicChoice !== undefined) {
    db.prepare("UPDATE answers SET public_choice = ? WHERE id = ?").run(patch.publicChoice, id);
  }
  if (patch.contact === undefined) return;
  db.prepare("UPDATE answers SET contact = ?, contact_consent = ? WHERE id = ?").run(
    patch.contact,
    patch.contactConsent ? 1 : 0,
    id,
  );
}
