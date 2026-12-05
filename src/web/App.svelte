<script lang="ts">
  import { HOTEL_NAME } from "../shared/config";
</script>

<main>
  <h1>{HOTEL_NAME}</h1>
</main>

<style>
  :root {
    --paper: #fbf7ef;
    --ink: #1f1a14;
    --serif: "Fraunces", Georgia, serif;
    --sans: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  }

  :global(body) {
    margin: 0;
    background: var(--paper);
    color: var(--ink);
    font-family: var(--sans);
  }

  main {
    padding: 1.5rem;
  }

  h1 {
    font-family: var(--serif);
    font-weight: 500;
  }
</style>
