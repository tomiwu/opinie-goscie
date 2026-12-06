<script lang="ts">
  import { endpoint, HOTEL_NAME, places } from "../shared/config";
  import { initialFlowState, selectStars, type FlowState, type StarRating } from "../shared/flow";
  import { saveLangOverride, type Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { parsePlace } from "../shared/place";
  import { applyHtmlLang } from "./htmlLang";
  import LangSwitch from "./LangSwitch.svelte";
  import { placeDisplayLabel } from "./placeLabel";
  import { resolveInitialLang } from "./langResolve";
  import { publicUrl } from "./publicUrl";
  import StarPicker from "./StarPicker.svelte";

  const logoSrc = publicUrl(import.meta.env.BASE_URL, "brand/logo.svg");
  let lang = $state<Lang>(resolveInitialLang(navigator.languages));
  let flow = $state<FlowState>(initialFlowState());

  const placeId = parsePlace(window.location.search, places);
  const placeLabel = $derived(placeDisplayLabel(placeId, lang, places));
  const showStars = $derived(flow.step === "stars");
  const inTestMode = endpoint.length === 0;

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
</script>

<div class="page">
  <header class="page-header">
    <div class="page-header-top">
      <a class="logo-link" href="https://www.gosciniecuniejow.pl/" rel="noopener noreferrer">
        <img src={logoSrc} alt={HOTEL_NAME} width="160" height="80" />
      </a>
      <LangSwitch value={lang} onChange={setLang} />
    </div>
    <h1 class="page-title">{t(lang, "questionStay")}</h1>
    {#if placeLabel}
      <p class="place-label">{placeLabel}</p>
    {/if}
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
    {/if}
  </main>

  <footer class="page-footer">
    <details class="gdpr-details">
      <summary>{t(lang, "gdprSummary")}</summary>
      <p>{t(lang, "gdprNote")}</p>
    </details>
  </footer>
</div>
