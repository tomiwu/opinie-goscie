<script lang="ts">
  import { MAX_DETAILS, MAX_ROOM } from "../shared/answer";
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import BackToStarsButton from "./BackToStarsButton.svelte";

  type Props = {
    lang: Lang;
    onSubmit: (fields: { midText: string; room: string }) => void;
    onBack: () => void;
  };

  let { lang, onSubmit, onBack }: Props = $props();

  let midText = $state("");
  let room = $state("");

  function submit(event: Event): void {
    event.preventDefault();
    onSubmit({ midText, room });
  }
</script>

<BackToStarsButton {lang} {onBack} />

<form class="mid-form" onsubmit={submit}>
  <label class="field-label" for="mid-details">{t(lang, "improveQuestion")}</label>
  <textarea id="mid-details" class="field-text" maxlength={MAX_DETAILS} bind:value={midText}
  ></textarea>

  <label class="field-label" for="mid-room">{t(lang, "roomLabel")}</label>
  <input
    id="mid-room"
    class="field-input"
    type="text"
    inputmode="text"
    maxlength={MAX_ROOM}
    bind:value={room}
  />

  <button type="submit" class="primary-btn">{t(lang, "sendButton")}</button>
</form>

<style>
  .mid-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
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
