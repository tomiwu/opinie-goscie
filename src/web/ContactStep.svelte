<script lang="ts">
  import { MAX_CONTACT } from "../shared/answer";
  import type { ContactSubmit } from "../shared/flow";
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { contactForSubmit } from "./contactField";
  import { HONEYPOT_FIELD_NAME } from "./honeypot";

  type Props = {
    lang: Lang;
    onSubmit: (fields: ContactSubmit, honeypot: string) => void;
    onDecline: (honeypot: string) => void;
    onBack: () => void;
  };

  let { lang, onSubmit, onDecline, onBack }: Props = $props();

  let contact = $state("");
  let contactConsent = $state(false);
  let honeypot = $state("");

  function submit(event: Event): void {
    event.preventDefault();
    onSubmit({ contact: contactForSubmit(contactConsent, contact), contactConsent }, honeypot);
  }

  function decline(): void {
    onDecline(honeypot);
  }
</script>

<button type="button" class="back-link" onclick={onBack}>{t(lang, "backToOverallScore")}</button>

<h2 class="step-title">{t(lang, "contactStepTitle")}</h2>
<p class="step-lead">{t(lang, "contactStepLead")}</p>

<form class="contact-form" onsubmit={submit}>
  <label class="field-label" for="contact-field">{t(lang, "contactLabel")}</label>
  <input
    id="contact-field"
    class="field-input"
    type="text"
    inputmode="text"
    maxlength={MAX_CONTACT}
    bind:value={contact}
    disabled={!contactConsent}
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
  <button type="button" class="decline-btn" onclick={decline}>{t(lang, "contactDecline")}</button>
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

  .step-title {
    margin: 0 0 0.5rem;
    font-family: var(--serif);
    font-weight: 500;
    font-size: 1.25rem;
    line-height: 1.35;
  }

  .step-lead {
    margin: 0 0 1.25rem;
    color: var(--muted);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .contact-form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .field-label {
    display: block;
    margin-bottom: 0.35rem;
    color: var(--muted);
    font-size: 0.9375rem;
  }

  .field-input {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--target-min);
    padding: 0.65rem 0.75rem;
    border: 1px solid var(--control);
    border-radius: var(--r-sm);
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 1rem;
  }

  .field-input:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .consent-label {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
    margin-top: 0.5rem;
    font-size: 0.875rem;
    line-height: 1.4;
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

  .decline-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--target-min);
    padding: 0.65rem 1rem;
    border: 1px solid var(--control);
    border-radius: var(--r-md);
    background: var(--card);
    color: var(--ink);
    font: inherit;
    font-size: 1rem;
    cursor: pointer;
  }
</style>
