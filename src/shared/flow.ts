import {
  newAnswer,
  type Answer,
  type CategoryScores,
  type Lang,
  type NewAnswerDeps,
  type PublicChoice,
} from "./answer.js";
import { shouldInvitePublic } from "./publicInvite.js";

export type Step = "stars" | "areas" | "invite" | "contact" | "thanks";

export type StarRating = 1 | 2 | 3 | 4 | 5;

export type FlowState = {
  step: Step;
  stars: StarRating | null;
  room: string;
  categoryScores: CategoryScores;
  details: string;
  contact: string;
  contactConsent: boolean;
  publicChoice: PublicChoice;
  answerId: string | null;
  answerCreatedAt: string | null;
};

export type FlowContext = {
  place: string;
  lang: Lang;
};

export type AreasSubmit = {
  categoryScores: CategoryScores;
  details?: string;
};

export type ContactSubmit = {
  contact?: string;
  contactConsent?: boolean;
};

export function initialFlowState(): FlowState {
  return emptyFields({ step: "stars", stars: null });
}

function emptyFields(base: Pick<FlowState, "step" | "stars">): FlowState {
  return {
    ...base,
    room: "",
    categoryScores: {},
    details: "",
    contact: "",
    contactConsent: false,
    publicChoice: null,
    answerId: null,
    answerCreatedAt: null,
  };
}

function newAnswerSession(): Pick<FlowState, "answerId" | "answerCreatedAt"> {
  return { answerId: crypto.randomUUID(), answerCreatedAt: new Date().toISOString() };
}

function trim(value: string | undefined): string {
  return value === undefined ? "" : value.trim();
}

function stepAfterStars(stars: StarRating): Step {
  return stars === 5 ? "invite" : "areas";
}

export function setRoomOnStars(state: FlowState, room: string): FlowState {
  if (state.step !== "stars") return state;
  return { ...state, room: room.slice(0, 10) };
}

export function selectStars(state: FlowState, stars: StarRating): FlowState {
  if (state.step !== "stars") return state;
  const room = state.room;
  return { ...emptyFields({ step: stepAfterStars(stars), stars }), room, ...newAnswerSession() };
}

function inviteAfterAreas(stars: StarRating, categoryScores: CategoryScores): Step {
  return shouldInvitePublic(stars, categoryScores) ? "invite" : "contact";
}

export function setAreaFields(
  state: FlowState,
  categoryScores: CategoryScores,
  details: string,
): FlowState {
  if (state.step !== "areas") return state;
  return { ...state, categoryScores, details };
}

export function submitAreas(state: FlowState, fields: AreasSubmit): FlowState {
  if (state.step !== "areas" || state.stars === null || state.stars === 5) return state;
  const categoryScores = compactScores(fields.categoryScores);
  const details = trim(fields.details);
  const step = inviteAfterAreas(state.stars, categoryScores);
  return { ...state, categoryScores, details, step };
}

export function submitContact(state: FlowState, fields: ContactSubmit): FlowState {
  if (state.step !== "contact") return state;
  const consent = fields.contactConsent ?? false;
  return {
    ...state,
    step: "thanks",
    contact: consent ? trim(fields.contact) : "",
    contactConsent: consent,
  };
}

export function declineContact(state: FlowState): FlowState {
  if (state.step !== "contact") return state;
  return { ...state, step: "thanks", contact: "", contactConsent: false };
}

export function choosePublic(state: FlowState, choice: "google" | "facebook"): FlowState {
  if (state.step !== "invite") return state;
  return { ...state, step: "thanks", publicChoice: choice };
}

export function backFromAreas(state: FlowState): FlowState {
  if (state.step !== "areas") return state;
  return { ...initialFlowState(), room: state.room };
}

export function backFromInvite(state: FlowState): FlowState {
  if (state.step !== "invite" || state.stars === null) return state;
  if (state.stars === 5) return { ...initialFlowState(), room: state.room };
  return { ...state, step: "areas", publicChoice: null };
}

export function backFromContact(state: FlowState): FlowState {
  if (state.step !== "contact") return state;
  return { ...state, step: "areas", contact: "", contactConsent: false };
}

function compactScores(scores: CategoryScores): CategoryScores {
  const out: CategoryScores = {};
  for (const [key, value] of Object.entries(scores)) {
    if (value !== undefined) out[key as keyof CategoryScores] = value;
  }
  return out;
}

function requireStars(state: FlowState): StarRating {
  if (state.stars === null) throw new Error("Missing stars");
  return state.stars;
}

function sessionDeps(state: FlowState, deps: NewAnswerDeps): NewAnswerDeps {
  if (state.answerId === null || state.answerCreatedAt === null) return deps;
  const answerId = state.answerId;
  const answerCreatedAt = state.answerCreatedAt;
  return {
    ...deps,
    id: deps.id ?? (() => answerId),
    now: deps.now ?? (() => new Date(answerCreatedAt)),
  };
}

export function toAnswer(state: FlowState, ctx: FlowContext, deps: NewAnswerDeps = {}): Answer {
  return newAnswer(
    {
      place: ctx.place,
      lang: ctx.lang,
      stars: requireStars(state),
      categoryScores: state.categoryScores,
      details: state.details,
      room: state.room,
      contact: state.contact,
      contactConsent: state.contactConsent,
      publicChoice: state.publicChoice,
    },
    sessionDeps(state, deps),
  );
}

export function shouldDispatchOnEnterInvite(step: Step, prev: Step): boolean {
  return step === "invite" && prev !== "invite";
}

export function shouldDispatchOnEnterContact(step: Step, prev: Step): boolean {
  return step === "contact" && prev === "areas";
}

export function shouldDispatchOnContactComplete(step: Step, prev: Step): boolean {
  return step === "thanks" && prev === "contact";
}
