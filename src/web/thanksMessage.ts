import type { MessageKey } from "../shared/i18n/en";
import type { FlowState } from "../shared/flow";

export function thanksMessageKey(state: FlowState): MessageKey {
  if (state.stars === 5) return "thanksFive";
  if (state.stars === 4) return "thanksFour";
  return "thanksLow";
}
