<script lang="ts">
  import type { MessageKey } from "../shared/i18n/en";
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";

  type Props = {
    lang: Lang;
    labelKey?: MessageKey;
    onBack: () => void;
  };

  let { lang, labelKey = "backToStars", onBack }: Props = $props();
</script>

<button type="button" class="back-link" onclick={onBack}>{t(lang, labelKey)}</button>

<style>
  .back-link {
    display: inline-flex;
    align-items: center;
    min-height: var(--target-min);
    margin-top: 1rem;
    padding: 0.25rem 0;
    border: none;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.9375rem;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
