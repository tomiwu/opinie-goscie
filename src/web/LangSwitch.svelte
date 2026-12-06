<script lang="ts">
  import { type Lang } from "../shared/lang";

  const OPTIONS: { lang: Lang; label: string }[] = [
    { lang: "pl", label: "PL" },
    { lang: "en", label: "EN" },
    { lang: "de", label: "DE" },
    { lang: "uk", label: "UK" },
  ];

  type Props = {
    value: Lang;
    onChange?: (lang: Lang) => void;
  };

  let { value, onChange }: Props = $props();
</script>

<div class="lang-switch" role="group" aria-label="Language">
  {#each OPTIONS as option (option.lang)}
    <button
      type="button"
      class="lang-btn"
      aria-pressed={value === option.lang}
      onclick={() => onChange?.(option.lang)}
    >
      {option.label}
    </button>
  {/each}
</div>
