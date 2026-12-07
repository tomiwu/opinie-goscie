<script lang="ts">
  import type { PublicChoice } from "../shared/answer";
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { reviewUrl } from "./reviewClick";
  import BackToStarsButton from "./BackToStarsButton.svelte";

  type Props = {
    lang: Lang;
    onChoose: (choice: Exclude<PublicChoice, null>) => void;
    onBack: () => void;
  };

  let { lang, onChoose, onBack }: Props = $props();

  function onLinkClick(choice: Exclude<PublicChoice, null>, event: MouseEvent): void {
    event.preventDefault();
    onChoose(choice);
  }
</script>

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

<BackToStarsButton {lang} {onBack} />

<style>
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
