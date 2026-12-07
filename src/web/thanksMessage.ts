import { t } from "../shared/i18n";
import type { MessageKey } from "../shared/i18n/en";
import type { FlowState } from "../shared/flow";
import type { Lang } from "../shared/lang";
import { areasLeadText } from "./areaRatings";

export function thanksMessageKey(state: FlowState): MessageKey {
  if (state.stars === 5) return "thanksFive";
  if (state.publicChoice !== null) return "thanksFour";
  return "thanksNoInvite";
}

export function inviteHeadingKey(state: FlowState): MessageKey {
  return state.stars === 5 ? "thanksFive" : "inviteThanksTitle";
}

export function inviteShowsLead(state: FlowState): boolean {
  return state.stars !== 5;
}

export function screenTitleKey(state: FlowState): MessageKey {
  if (state.step === "stars") return "questionStay";
  return titleAfterStars(state);
}

function titleAfterStars(state: FlowState): MessageKey {
  if (state.step === "areas") return "areasTitle";
  if (state.step === "contact") return "contactStepTitle";
  if (state.step === "thanks") return thanksMessageKey(state);
  return inviteHeadingKey(state);
}

export function screenLead(state: FlowState, lang: Lang): string {
  if (state.step === "stars") return t(lang, "firstLead");
  if (state.step === "areas") return areaStepLead(state, lang);
  if (state.step === "invite") return inviteStepLead(state, lang);
  if (state.step === "contact") return t(lang, "contactStepLead");
  return "";
}

function areaStepLead(state: FlowState, lang: Lang): string {
  if (state.stars === null) return "";
  return areasLeadText(lang, state.stars);
}

function inviteStepLead(state: FlowState, lang: Lang): string {
  if (!inviteShowsLead(state)) return "";
  return t(lang, "inviteThanksLead");
}
