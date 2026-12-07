<script lang="ts">
  import { HOTEL_NAME, places } from "../shared/config";
  import type { CategoryScores, PublicChoice } from "../shared/answer";
  import { endpoint } from "./feedbackEndpoint";
  import {
    backFromAreas,
    backFromContact,
    backFromInvite,
    initialFlowState,
    selectStars,
    setAreaFields,
    setRoomOnStars,
    type AreasSubmit,
    type ContactSubmit,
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
  import {
    completeContactStep,
    continueFromAreas,
    dispatchInviteIfNeeded,
    skipContactStep,
  } from "./flowActions";
  import { completePublicChoice } from "./publicReviewHandler";
  import { screenLead, screenTitleKey } from "./thanksMessage";

  const logoSrc = publicUrl(import.meta.env.BASE_URL, "brand/logo.svg");
  let lang = $state<Lang>(resolveInitialLang(navigator.languages));
  let flow = $state<FlowState>(initialFlowState());

  const placeId = parsePlace(window.location.search, places);
  const placeLabel = $derived(placeDisplayLabel(placeId, lang, places));
  const showStars = $derived(flow.step === "stars");
  const inTestMode = endpoint.length === 0;
  const flowCtx = $derived({ place: placeId, lang });
  const titleKey = $derived(screenTitleKey(flow));
  const lead = $derived(screenLead(flow, lang));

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

  function onAreaEdit(categoryScores: CategoryScores, details: string): void {
    flow = setAreaFields(flow, categoryScores, details);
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

  async function onPublicChoose(choice: Exclude<PublicChoice, null>): Promise<void> {
    await completePublicChoice(flow, choice, flowCtx, localStorage, (next) => {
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
    <h1 class="page-title">{t(lang, titleKey)}</h1>
    {#if lead}
      <p class="first-lead">{lead}</p>
    {/if}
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
        categoryScores={flow.categoryScores}
        details={flow.details}
        onEdit={onAreaEdit}
        onContinue={onAreasContinue}
        onBack={onBackFromAreas}
      />
    {:else if flow.step === "invite"}
      <PublicReviewChoice {lang} onChoose={onPublicChoose} onBack={onBackToStars} />
    {:else if flow.step === "contact"}
      <ContactStep
        {lang}
        onSubmit={onContactSubmit}
        onDecline={onContactDecline}
        onBack={onBackFromContact}
      />
    {/if}
  </main>

  <footer class="page-footer">
    <details class="gdpr-details">
      <summary>{t(lang, "gdprSummary")}</summary>
      <p>{t(lang, "gdprNote")}</p>
    </details>
  </footer>
</div>
