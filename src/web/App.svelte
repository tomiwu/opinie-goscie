<script lang="ts">
  import { HOTEL_NAME, places } from "../shared/config";
  import { endpoint } from "./feedbackEndpoint";
  import {
    backFromAreas,
    backFromContact,
    backFromInvite,
    initialFlowState,
    selectStars,
    setRoomOnStars,
    type FlowState,
    type StarRating,
  } from "../shared/flow";
  import { saveLangOverride, type Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { parsePlace } from "../shared/place";
  import { applyHtmlLang } from "./htmlLang";
  import LangSwitch from "./LangSwitch.svelte";
  import { placeDisplayLabel } from "./placeLabel";
  import { resolveInitialLang } from "./langResolve";
  import { publicUrl } from "./publicUrl";
  import StarsFirstStep from "./StarsFirstStep.svelte";
  import AreaRatings from "./AreaRatings.svelte";
  import ContactStep from "./ContactStep.svelte";
  import PublicReviewChoice from "./PublicReviewChoice.svelte";
  import ThanksDone from "./ThanksDone.svelte";
  import {
    completeContactStep,
    continueFromAreas,
    dispatchInviteIfNeeded,
    skipContactStep,
  } from "./flowActions";
  import { completePublicChoice } from "./publicReviewHandler";
  import { inviteHeadingKey, inviteShowsLead, thanksMessageKey } from "./thanksMessage";
  import type { PublicChoice } from "../shared/answer";
  import type { AreasSubmit, ContactSubmit } from "../shared/flow";

  const logoSrc = publicUrl(import.meta.env.BASE_URL, "brand/logo.svg");
  let lang = $state<Lang>(resolveInitialLang(navigator.languages));
  let flow = $state<FlowState>(initialFlowState());

  const placeId = parsePlace(window.location.search, places);
  const placeLabel = $derived(placeDisplayLabel(placeId, lang, places));
  const showStars = $derived(flow.step === "stars");
  const inTestMode = endpoint.length === 0;
  const flowCtx = $derived({ place: placeId, lang });
  const thanksKey = $derived(thanksMessageKey(flow));
  const inviteHeading = $derived(inviteHeadingKey(flow));
  const inviteLead = $derived(inviteShowsLead(flow));

  $effect(() => {
    applyHtmlLang(lang);
  });

  function setLang(next: Lang): void {
    lang = next;
    saveLangOverride(next);
  }

  async function onSelectStars(stars: StarRating): Promise<void> {
    const prev = flow;
    const next = selectStars(flow, stars);
    flow = next;
    await dispatchInviteIfNeeded(next, prev, flowCtx, localStorage);
  }

  function onRoomChange(room: string): void {
    flow = setRoomOnStars(flow, room);
  }

  function onBackToStars(): void {
    flow = backFromInvite(flow);
  }

  function onBackFromAreas(): void {
    flow = backFromAreas(flow);
  }

  function onBackFromContact(): void {
    flow = backFromContact(flow);
  }

  async function onAreasContinue(fields: AreasSubmit): Promise<void> {
    await continueFromAreas(flow, fields, flowCtx, localStorage, (next) => {
      flow = next;
    });
  }

  async function onContactSubmit(fields: ContactSubmit, honeypot: string): Promise<void> {
    await completeContactStep(flow, fields, honeypot, flowCtx, localStorage, (next) => {
      flow = next;
    });
  }

  async function onContactDecline(honeypot: string): Promise<void> {
    await skipContactStep(flow, honeypot, flowCtx, localStorage, (next) => {
      flow = next;
    });
  }

  function onPublicChoose(choice: Exclude<PublicChoice, null>): void {
    completePublicChoice(flow, choice, (next) => {
      flow = next;
    });
  }
</script>

<div class="page">
  <header class="page-header">
    <div class="page-header-top">
      <a class="logo-link" href="https://www.gosciniecuniejow.pl/" rel="noopener noreferrer">
        <img src={logoSrc} alt={HOTEL_NAME} width="132" height="66" />
      </a>
      <LangSwitch value={lang} onChange={setLang} />
    </div>
    {#if placeLabel}
      <p class="place-chip">{placeLabel}</p>
    {/if}
    <h1 class="page-title">{t(lang, "questionStay")}</h1>
    <p class="first-lead">{t(lang, "firstLead")}</p>
  </header>

  <main class="page-main">
    {#if inTestMode}
      <p class="test-badge" role="status">{t(lang, "testModeBadge")}</p>
    {/if}
    {#if showStars}
      <StarsFirstStep {lang} room={flow.room} {onRoomChange} onSelect={onSelectStars} />
    {:else if flow.step === "areas" && flow.stars !== null}
      <AreaRatings
        {lang}
        place={placeId}
        stars={flow.stars}
        onContinue={onAreasContinue}
        onBack={onBackFromAreas}
      />
    {:else if flow.step === "invite"}
      <PublicReviewChoice
        {lang}
        headingKey={inviteHeading}
        showLead={inviteLead}
        onChoose={onPublicChoose}
        onBack={onBackToStars}
      />
    {:else if flow.step === "contact"}
      <ContactStep
        {lang}
        onSubmit={onContactSubmit}
        onDecline={onContactDecline}
        onBack={onBackFromContact}
      />
    {:else if flow.step === "thanks"}
      <ThanksDone {lang} messageKey={thanksKey} />
    {/if}
  </main>

  <footer class="page-footer">
    <details class="gdpr-details">
      <summary>{t(lang, "gdprSummary")}</summary>
      <p>{t(lang, "gdprNote")}</p>
    </details>
  </footer>
</div>
