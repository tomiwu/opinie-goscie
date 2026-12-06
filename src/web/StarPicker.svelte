<script lang="ts">
  import type { Lang } from "../shared/lang";
  import type { StarRating } from "../shared/flow";
  import { t } from "../shared/i18n";
  import { STAR_VALUES, starAriaKey, starOnArrowKey } from "./starPicker";

  type Props = {
    lang: Lang;
    value: StarRating | null;
    groupLabel: string;
    onSelect?: (stars: StarRating) => void;
  };

  let { lang, value, groupLabel, onSelect }: Props = $props();

  function select(stars: StarRating): void {
    onSelect?.(stars);
  }

  function onKeyDown(event: KeyboardEvent): void {
    const next = starOnArrowKey(value, event.key);
    if (next === null) return;
    event.preventDefault();
    select(next);
  }

  function isFilled(stars: StarRating): boolean {
    return value !== null && stars <= value;
  }
</script>

<div
  class="star-picker"
  role="radiogroup"
  aria-label={groupLabel}
  tabindex="0"
  onkeydown={onKeyDown}
>
  {#each STAR_VALUES as stars (stars)}
    <button
      type="button"
      class="star-btn"
      class:star-btn--filled={isFilled(stars)}
      role="radio"
      aria-checked={value === stars}
      aria-label={t(lang, starAriaKey(stars))}
      onclick={() => select(stars)}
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
    justify-content: center;
    margin-top: 1.5rem;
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

  .star-btn:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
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
