import {
  newAnswer,
  type Answer,
  type AnswerCategory,
  type Lang,
  type NewAnswerDeps,
  type PublicChoice,
} from "./answer.js";

export type Step = "stars" | "high" | "mid" | "low" | "thanks";

export type StarRating = 1 | 2 | 3 | 4 | 5;

export type FlowState = {
  step: Step;
  stars: StarRating | null;
  midText: string;
  room: string;
  categories: AnswerCategory[];
  details: string;
  contact: string;
  contactConsent: boolean;
  publicChoice: PublicChoice;
};

export type FlowConfig = {
  showPublicLinksAfterLowScore: boolean;
};

export type FlowContext = {
  place: string;
  lang: Lang;
};

export type MidSubmit = {
  midText?: string;
  room?: string;
};

export type LowSubmit = {
  categories: AnswerCategory[];
  details?: string;
  room?: string;
  contact?: string;
  contactConsent?: boolean;
};

export function initialFlowState(): FlowState {
  return emptyFields({ step: "stars", stars: null });
}

function emptyFields(base: Pick<FlowState, "step" | "stars">): FlowState {
  return {
    ...base,
    midText: "",
    room: "",
    categories: [],
    details: "",
    contact: "",
    contactConsent: false,
    publicChoice: null,
  };
}

function trim(value: string | undefined): string {
  return value === undefined ? "" : value.trim();
}

function stepForStars(stars: StarRating): Step {
  if (stars === 5) return "high";
  if (stars === 4) return "mid";
  return "low";
}

export function selectStars(state: FlowState, stars: StarRating): FlowState {
  if (state.step !== "stars") return state;
  return emptyFields({ step: stepForStars(stars), stars });
}

export function submitMid(state: FlowState, fields: MidSubmit): FlowState {
  if (state.step !== "mid" || state.stars !== 4) return state;
  return {
    ...state,
    step: "high",
    midText: trim(fields.midText),
    room: trim(fields.room),
  };
}

export function submitLow(state: FlowState, fields: LowSubmit): FlowState {
  if (state.step !== "low" || state.stars === null || state.stars >= 4) return state;
  return {
    ...state,
    step: "thanks",
    categories: [...fields.categories],
    details: trim(fields.details),
    room: trim(fields.room),
    contact: trim(fields.contact),
    contactConsent: fields.contactConsent ?? false,
  };
}

export function choosePublic(state: FlowState, choice: "google" | "facebook"): FlowState {
  if (state.step !== "high") return state;
  return { ...state, step: "thanks", publicChoice: choice };
}

export function backToStars(state: FlowState): FlowState {
  if (state.step !== "mid" && state.step !== "low") return state;
  return initialFlowState();
}

export function showSmallPublicLinks(state: FlowState, config: FlowConfig): boolean {
  if (state.step !== "thanks") return false;
  if (state.stars === null || state.stars > 3) return false;
  return config.showPublicLinksAfterLowScore;
}

function detailsForAnswer(state: FlowState): string {
  if (state.stars === 4) return state.midText;
  return state.details;
}

export function toAnswer(state: FlowState, ctx: FlowContext, deps: NewAnswerDeps = {}): Answer {
  const stars = state.stars ?? 1;
  return newAnswer(
    {
      place: ctx.place,
      lang: ctx.lang,
      stars,
      categories: state.categories,
      details: detailsForAnswer(state),
      room: state.room,
      contact: state.contact,
      contactConsent: state.contactConsent,
      publicChoice: state.publicChoice,
    },
    deps,
  );
}
