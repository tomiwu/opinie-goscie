<script lang="ts">
  import { MAX_ROOM } from "../shared/answer";
  import type { Lang } from "../shared/lang";
  import type { StarRating } from "../shared/flow";
  import { t } from "../shared/i18n";
  import StarPicker from "./StarPicker.svelte";

  type Props = {
    lang: Lang;
    room: string;
    onRoomChange: (room: string) => void;
    onSelect: (stars: StarRating) => void;
  };

  let { lang, room, onRoomChange, onSelect }: Props = $props();
</script>

<StarPicker {lang} value={null} groupLabel={t(lang, "questionStay")} {onSelect} />

<label class="field-label" for="stars-room">{t(lang, "roomLabel")}</label>
<input
  id="stars-room"
  class="field-input"
  type="text"
  inputmode="text"
  maxlength={MAX_ROOM}
  value={room}
  oninput={(event) => onRoomChange((event.currentTarget as HTMLInputElement).value)}
/>

<style>
  .field-label {
    display: block;
    margin-top: 1rem;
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
</style>
