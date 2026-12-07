<script lang="ts">
  import { HOTEL_NAME, places, showPublicLinksAfterLowScore } from "../shared/config";
  import { endpoint } from "./feedbackEndpoint";
  import {
    backToStars,
    initialFlowState,
    selectStars,
    showSmallPublicLinks,
    submitMid,
    type FlowState,
    type LowSubmit,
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
  import StarPicker from "./StarPicker.svelte";
  import MidScoreForm from "./MidScoreForm.svelte";
  import LowScoreForm from "./LowScoreForm.svelte";
  import PublicReviewChoice from "./PublicReviewChoice.svelte";
  import SmallPublicLinks from "./SmallPublicLinks.svelte";
  import ThanksDone from "./ThanksDone.svelte";
  import { completeLowScoreSubmit } from "./lowScoreSubmit";
  import { dispatchFlowAnswer } from "./dispatchAnswer";
  import { completePublicChoice } from "./publicReviewHandler";
  import { thanksMessageKey } from "./thanksMessage";
  import type { PublicChoice } from "../shared/answer";

  const logoSrc = publicUrl(import.meta.env.BASE_URL, "brand/logo.svg");
  let lang = $state<Lang>(resolveInitialLang(navigator.languages));
  let flow = $state<FlowState>(initialFlowState());

  const placeId = parsePlace(window.location.search, places);
  const placeLabel = $derived(placeDisplayLabel(placeId, lang, places));
  const showStars = $derived(flow.step === "stars");
  const inTestMode = endpoint.length === 0;
  const flowCtx = $derived({ place: placeId, lang });
  const thanksKey = $derived(thanksMessageKey(flow));
  const showLowPublicLinks = $derived(showSmallPublicLinks(flow, { showPublicLinksAfterLowScore }));

  $effect(() => {
    applyHtmlLang(lang);
  });

  function setLang(next: Lang): void {
    lang = next;
    saveLangOverride(next);
  }

  function onSelectStars(stars: StarRating): void {
    flow = selectStars(flow, stars);
  }

  function onBackToStars(): void {
    flow = backToStars(flow);
  }

  async function onMidSubmit(fields: { midText: string; room: string }): Promise<void> {
    const next = submitMid(flow, fields);
    flow = next;
    await dispatchFlowAnswer(next, flowCtx, localStorage);
  }

  async function onLowSubmit(fields: LowSubmit, honeypot: string): Promise<void> {
    await completeLowScoreSubmit(flow, fields, honeypot, flowCtx, localStorage, (next) => {
      flow = next;
    });
  }

  function onPublicChoose(choice: Exclude<PublicChoice, null>): void {
    completePublicChoice(flow, choice, flowCtx, localStorage, (next) => {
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
      <StarPicker
        {lang}
        value={flow.stars}
        groupLabel={t(lang, "questionStay")}
        onSelect={onSelectStars}
      />
    {:else if flow.step === "mid"}
      <MidScoreForm {lang} onSubmit={onMidSubmit} onBack={onBackToStars} />
    {:else if flow.step === "low"}
      <LowScoreForm {lang} onSubmit={onLowSubmit} onBack={onBackToStars} />
    {:else if flow.step === "high"}
      <PublicReviewChoice {lang} {thanksKey} onChoose={onPublicChoose} onBack={onBackToStars} />
    {:else if flow.step === "thanks"}
      <ThanksDone {lang} messageKey={thanksKey} />
      {#if showLowPublicLinks}
        <SmallPublicLinks {lang} />
      {/if}
    {/if}
  </main>

  <footer class="page-footer">
    <details class="gdpr-details">
      <summary>{t(lang, "gdprSummary")}</summary>
      <p>{t(lang, "gdprNote")}</p>
    </details>
  </footer>
</div>
