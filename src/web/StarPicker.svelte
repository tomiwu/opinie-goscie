<script lang="ts">
  import type { Lang } from "../shared/lang";
  import type { StarRating } from "../shared/flow";
  import { t } from "../shared/i18n";
  import { STAR_VALUES, starAriaKey, starFilled, starOnArrowKey } from "./starPicker";

  type Props = {
    lang: Lang;
    value: StarRating | null;
    groupLabel: string;
    onSelect?: (stars: StarRating) => void;
  };

  let { lang, value, groupLabel, onSelect }: Props = $props();

  function onStarKey(event: KeyboardEvent, current: StarRating): void {
    const next = starOnArrowKey(current, event.key);
    if (next === null) return;
    event.preventDefault();
    if (next !== current) onSelect?.(next);
  }
</script>

<div class="star-picker" role="radiogroup" aria-label={groupLabel}>
  {#each STAR_VALUES as stars (stars)}
    <button
      type="button"
      class="star-btn"
      class:star-btn--filled={starFilled(value, stars)}
      role="radio"
      aria-checked={value === stars}
      aria-label={t(lang, starAriaKey(stars))}
      onclick={() => onSelect?.(stars)}
      onkeydown={(event) => onStarKey(event, stars)}
    >
      <svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M12 2.5l2.93 5.94 6.55.95-4.74 4.62 1.12 6.53L12 17.77l-5.86 3.08 1.12-6.53-4.74-4.62 6.55-.95L12 2.5z"
        />
      </svg>
    </button>
  {/each}
</div>

<style>
  .star-picker {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    justify-content: flex-start;
    margin-top: 1.25rem;
  }

  .star-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--target-min);
    min-height: var(--target-min);
    padding: 0.25rem;
    border: 2px solid var(--control);
    border-radius: var(--r-sm);
    background: var(--card);
    cursor: pointer;
  }

  .star-icon {
    width: 1.75rem;
    height: 1.75rem;
    fill: none;
    stroke: var(--control);
    stroke-width: 1.5;
  }

  .star-btn--filled .star-icon {
    fill: var(--gold);
    stroke: var(--gold);
  }
</style>
