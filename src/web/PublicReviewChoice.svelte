<script lang="ts">
  import type { PublicChoice } from "../shared/answer";
  import type { Lang } from "../shared/lang";
  import type { MessageKey } from "../shared/i18n/en";
  import { t } from "../shared/i18n";
  import { reviewUrl } from "./reviewClick";
  import BackToStarsButton from "./BackToStarsButton.svelte";

  type Props = {
    lang: Lang;
    headingKey: MessageKey;
    showLead: boolean;
    onChoose: (choice: Exclude<PublicChoice, null>) => void;
    onBack: () => void;
  };

  let { lang, headingKey, showLead, onChoose, onBack }: Props = $props();

  function onLinkClick(choice: Exclude<PublicChoice, null>, event: MouseEvent): void {
    event.preventDefault();
    onChoose(choice);
  }
</script>

<BackToStarsButton {lang} {onBack} />

<h2 class="thanks-heading">{t(lang, headingKey)}</h2>
{#if showLead}
  <p class="invite-lead">{t(lang, "inviteThanksLead")}</p>
{/if}

<div class="review-actions">
  <a
    class="review-btn"
    href={reviewUrl("google")}
    target="_blank"
    rel="noopener"
    onclick={(event) => onLinkClick("google", event)}
  >
    {t(lang, "reviewGoogle")}
  </a>
  <a
    class="review-btn"
    href={reviewUrl("facebook")}
    target="_blank"
    rel="noopener"
    onclick={(event) => onLinkClick("facebook", event)}
  >
    {t(lang, "reviewFacebook")}
  </a>
</div>

<style>
  .thanks-heading {
    margin: 0 0 0.75rem;
    font-family: var(--serif);
    font-weight: 500;
    font-size: 1.25rem;
    line-height: 1.35;
  }

  .invite-lead {
    margin: 0 0 1.25rem;
    color: var(--muted);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .review-actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .review-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: var(--target-min);
    padding: 0.85rem 1rem;
    border-radius: var(--r-md);
    background: var(--gold);
    color: var(--on-gold);
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    text-align: center;
    text-decoration: none;
  }
</style>
