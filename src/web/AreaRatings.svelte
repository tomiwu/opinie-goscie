<script lang="ts">
  import { MAX_DETAILS } from "../shared/answer";
  import { areasForPlace, type Area } from "../shared/config";
  import type { AreasSubmit, StarRating } from "../shared/flow";
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { areaLabelKey, areaScoreValue, areasLeadText, setAreaScore } from "./areaRatings";
  import StarPicker from "./StarPicker.svelte";

  type Props = {
    lang: Lang;
    place: string;
    stars: StarRating;
    onContinue: (fields: AreasSubmit) => void;
    onBack: () => void;
  };

  let { lang, place, stars, onContinue, onBack }: Props = $props();

  let categoryScores = $state<AreasSubmit["categoryScores"]>({});
  let details = $state("");

  const areas = $derived(areasForPlace(place));

  function onAreaSelect(area: Area, rating: StarRating): void {
    categoryScores = setAreaScore(categoryScores, area, rating);
  }

  function clearArea(area: Area): void {
    categoryScores = setAreaScore(categoryScores, area, null);
  }

  function submit(event: Event): void {
    event.preventDefault();
    onContinue({ categoryScores, details });
  }
</script>

<button type="button" class="back-link" onclick={onBack}>{t(lang, "backToOverallScore")}</button>

<h2 class="areas-title">{t(lang, "areasTitle")}</h2>
<p class="areas-lead">{areasLeadText(lang, stars)}</p>

<form class="areas-form" onsubmit={submit}>
  {#each areas as area (area)}
    {@const label = t(lang, areaLabelKey(area, place))}
    {@const score = areaScoreValue(categoryScores, area)}
    <div class="area-row">
      <p class="area-label" id="area-label-{area}">{label}</p>
      <p class="area-hint">{t(lang, "areaSkipHint")}</p>
      <StarPicker
        {lang}
        value={score}
        groupLabel={label}
        onSelect={(rating) => onAreaSelect(area, rating)}
      />
      {#if score !== null}
        <button type="button" class="clear-btn" onclick={() => clearArea(area)}>
          {t(lang, "areaClearRating")}
        </button>
      {/if}
    </div>
  {/each}

  <label class="field-label" for="area-details">{t(lang, "detailsLabel")}</label>
  <textarea id="area-details" class="field-text" maxlength={MAX_DETAILS} bind:value={details}
  ></textarea>

  <button type="submit" class="primary-btn">{t(lang, "continueButton")}</button>
</form>

<style>
  .back-link {
    display: inline-flex;
    align-items: center;
    min-height: var(--target-min);
    margin-bottom: 1rem;
    padding: 0.25rem 0;
    border: none;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.9375rem;
    text-decoration: underline;
    cursor: pointer;
  }

  .areas-title {
    margin: 0 0 0.5rem;
    font-family: var(--serif);
    font-weight: 500;
    font-size: 1.25rem;
    line-height: 1.35;
  }

  .areas-lead {
    margin: 0 0 1.25rem;
    color: var(--muted);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .areas-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .area-row {
    margin-bottom: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid var(--line);
  }

  .area-label {
    margin: 0 0 0.15rem;
    font-weight: 600;
    font-size: 1rem;
  }

  .area-hint {
    margin: 0 0 0.35rem;
    color: var(--muted);
    font-size: 0.8125rem;
  }

  .clear-btn {
    display: inline-flex;
    align-items: center;
    min-height: var(--target-min);
    margin-top: 0.35rem;
    padding: 0.25rem 0;
    border: none;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.875rem;
    text-decoration: underline;
    cursor: pointer;
  }

  .field-label {
    display: block;
    margin-top: 0.5rem;
    margin-bottom: 0.35rem;
    color: var(--muted);
    font-size: 0.9375rem;
  }

  .field-text {
    box-sizing: border-box;
    width: 100%;
    min-height: 5rem;
    padding: 0.65rem 0.75rem;
    border: 1px solid var(--control);
    border-radius: var(--r-sm);
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 1rem;
    resize: vertical;
  }

  .primary-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--target-min);
    margin-top: 0.75rem;
    padding: 0.85rem 1rem;
    border: none;
    border-radius: var(--r-md);
    background: var(--gold);
    color: var(--on-gold);
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
  }
</style>
