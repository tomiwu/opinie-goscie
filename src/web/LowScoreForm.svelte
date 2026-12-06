<script lang="ts">
  import { MAX_CONTACT, MAX_DETAILS, MAX_ROOM, type AnswerCategory } from "../shared/answer";
  import type { Lang } from "../shared/lang";
  import type { LowSubmit } from "../shared/flow";
  import { t } from "../shared/i18n";
  import BackToStarsButton from "./BackToStarsButton.svelte";
  import { contactForSubmit, isContactDisabled } from "./contactField";
  import { HONEYPOT_FIELD_NAME } from "./honeypot";
  import { categoryLabelKey, LOW_SCORE_CATEGORIES, toggleCategory } from "./lowScoreCategories";

  type Props = {
    lang: Lang;
    onSubmit: (fields: LowSubmit, honeypot: string) => void;
    onBack: () => void;
  };

  let { lang, onSubmit, onBack }: Props = $props();

  let categories = $state<AnswerCategory[]>([]);
  let details = $state("");
  let room = $state("");
  let contact = $state("");
  let contactConsent = $state(false);
  let honeypot = $state("");

  const contactDisabled = $derived(isContactDisabled(contactConsent));

  function onCategoryChange(category: AnswerCategory, checked: boolean): void {
    const has = categories.includes(category);
    if (checked === has) return;
    categories = toggleCategory(categories, category);
  }

  function submit(event: Event): void {
    event.preventDefault();
    const fields: LowSubmit = {
      categories,
      details,
      room,
      contact: contactForSubmit(contactConsent, contact),
      contactConsent,
    };
    onSubmit(fields, honeypot);
  }
</script>

<BackToStarsButton {lang} {onBack} />

<form class="low-form" onsubmit={submit}>
  <div class="category-chips" role="group" aria-label={t(lang, "questionStay")}>
    {#each LOW_SCORE_CATEGORIES as category (category)}
      {@const inputId = `low-cat-${category}`}
      <label class="chip" class:chip-on={categories.includes(category)}>
        <input
          id={inputId}
          class="chip-input"
          type="checkbox"
          checked={categories.includes(category)}
          onchange={(event) =>
            onCategoryChange(category, (event.currentTarget as HTMLInputElement).checked)}
        />
        {t(lang, categoryLabelKey(category))}
      </label>
    {/each}
  </div>

  <label class="field-label" for="low-details">{t(lang, "detailsLabel")}</label>
  <textarea id="low-details" class="field-text" maxlength={MAX_DETAILS} bind:value={details}
  ></textarea>

  <label class="field-label" for="low-room">{t(lang, "roomLabel")}</label>
  <input
    id="low-room"
    class="field-input"
    type="text"
    inputmode="text"
    maxlength={MAX_ROOM}
    bind:value={room}
  />

  <label class="field-label" for="low-contact">{t(lang, "contactLabel")}</label>
  <input
    id="low-contact"
    class="field-input"
    type="text"
    inputmode="text"
    maxlength={MAX_CONTACT}
    bind:value={contact}
    disabled={contactDisabled}
  />

  <label class="consent-label">
    <input class="consent-check" type="checkbox" bind:checked={contactConsent} />
    <span>{t(lang, "consentText")}</span>
  </label>

  <input
    class="honeypot"
    type="text"
    name={HONEYPOT_FIELD_NAME}
    tabindex="-1"
    autocomplete="off"
    aria-hidden="true"
    bind:value={honeypot}
  />

  <button type="submit" class="primary-btn">{t(lang, "sendButton")}</button>
</form>

<style>
  .low-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .category-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .chip {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--target-min);
    padding: 0.5rem 0.85rem;
    border: 1px solid var(--control);
    border-radius: var(--r-md);
    background: var(--card);
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .chip-on {
    border-color: var(--gold);
    background: color-mix(in srgb, var(--gold) 22%, var(--card));
    color: var(--gold-text);
  }

  .chip-input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .field-label {
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .field-text {
    min-height: 6rem;
    padding: 0.65rem 0.75rem;
    border: 1px solid var(--control);
    border-radius: var(--r-sm);
    font: inherit;
    resize: vertical;
  }

  .field-input {
    min-height: var(--target-min);
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--control);
    border-radius: var(--r-sm);
    font: inherit;
  }

  .field-input:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .consent-label {
    display: flex;
    gap: 0.65rem;
    align-items: flex-start;
    margin-top: 0.25rem;
    font-size: 0.9375rem;
    cursor: pointer;
  }

  .consent-check {
    flex-shrink: 0;
    width: 1.25rem;
    height: 1.25rem;
    margin-top: 0.15rem;
  }

  .honeypot {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  .primary-btn {
    margin-top: 0.5rem;
    min-height: var(--target-min);
    padding: 0.65rem 1rem;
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
