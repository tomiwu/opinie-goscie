import type { MessageKey } from "../shared/i18n/en";
import type { FlowState } from "../shared/flow";

export function thanksMessageKey(state: FlowState): MessageKey {
  if (state.publicChoice !== null) {
    return state.stars === 5 ? "thanksFive" : "thanksFour";
  }
  if (state.stars === 5) return "thanksFive";
  if (state.stars === 4) return "thanksFour";
  return "thanksNoInvite";
}

export function inviteHeadingKey(state: FlowState): MessageKey {
  return state.stars === 5 ? "thanksFive" : "inviteThanksTitle";
}

export function inviteShowsLead(state: FlowState): boolean {
  return state.stars !== 5;
}
