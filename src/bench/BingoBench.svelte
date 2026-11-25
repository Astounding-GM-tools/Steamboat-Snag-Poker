<script lang="ts">
  /** The bingo table on its own, to play: a new game with a new seed each time, at a pace to pick. */
  import Bingo from '../ui/bingo/Bingo.svelte';

  const PACES = [2000, 3500, 5000];
  let pace = $state(3500);
  let seed = $state(Date.now() >>> 0);
  let tally = $state<Record<string, number>>({});
  const players = [{ id: 'you', human: true }, { id: 'ellie', delay: 1 }, { id: 'gaylord', delay: 3 }, { id: 'quist', delay: 2 }];
  const names = { you: 'Captain', ellie: 'Ellie', gaylord: 'Gaylord', quist: 'Widow' };
</script>

<div class="bar">
  {#each PACES as p (p)}<button class="ghost" class:on={pace === p} onclick={() => ((pace = p), (seed = Date.now() >>> 0))}>{p / 1000}s</button>{/each}
  <button class="ghost" onclick={() => (seed = Date.now() >>> 0)}>New game</button>
  <span class="tally">{Object.entries(tally).map(([id, n]) => `${names[id as keyof typeof names]} ${n}`).join(' · ')}</span>
</div>
{#key `${seed}:${pace}`}
  <Bingo {seed} {players} {names} {pace} onend={(w) => (tally = { ...tally, [w]: (tally[w] ?? 0) + 1 })} />
{/key}

<style>
  /* (Above the table, scrolled past: the auntie's sign stays clear.) */
  .bar {
    display: flex;
    justify-content: center;
    padding: 0.3rem;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.7rem;
  }
  .bar button {
    padding: 0.15rem 0.4rem;
    font-size: 0.7rem;
  }
  .bar button.on {
    background: var(--paper);
    color: var(--ink);
  }
  .tally {
    color: var(--grey);
  }
</style>
