<script lang="ts">
  import type { Lang } from "../shared/lang";
  import type { MessageKey } from "../shared/i18n/en";
  import { t } from "../shared/i18n";

  type Props = {
    lang: Lang;
    messageKey: MessageKey;
  };

  let { lang, messageKey }: Props = $props();
</script>

<h2 class="thanks-heading">{t(lang, messageKey)}</h2>

<style>
  .thanks-heading {
    margin: 0;
    font-family: var(--serif);
    font-weight: 500;
    font-size: 1.25rem;
    line-height: 1.35;
  }
</style>
