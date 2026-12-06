<script lang="ts">
  import type { Lang } from "../shared/lang";
  import { t } from "../shared/i18n";
  import { reviewUrl } from "./reviewClick";

  type Props = {
    lang: Lang;
  };

  let { lang }: Props = $props();
</script>

<p class="public-link-line">
  {t(lang, "publicLinkHint")}
  <a class="public-link" href={reviewUrl("google")} target="_blank" rel="noopener">
    {t(lang, "reviewGoogle")}
  </a>
  ·
  <a class="public-link" href={reviewUrl("facebook")} target="_blank" rel="noopener">
    {t(lang, "reviewFacebook")}
  </a>
</p>

<style>
  .public-link-line {
    margin: 1rem 0 0;
    font-size: 0.8125rem;
    color: var(--muted);
    line-height: 1.45;
  }

  .public-link {
    color: var(--link);
    font-weight: 600;
  }
</style>
