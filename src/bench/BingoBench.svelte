<script lang="ts">
  /** The bingo table on its own, to play: a new game with a new seed each time (the pace is on the table). */
  import Bingo from '../ui/bingo/Bingo.svelte';

  let seed = $state(Date.now() >>> 0);
  let tally = $state<Record<string, number>>({});
  // Big, manly captains at a bingo sheet; Gaylord misses calls, marks the wrong square, and hates it.
  const players = [{ id: 'you', human: true }, { id: 'gaylord', delay: 2, miss: 0.25, wrong: 0.06 }, { id: 'crabb', delay: 1 }, { id: 'dunn', delay: 2 }];
  const names = { you: 'Captain', ellie: 'Ellie', gaylord: 'Gaylord', crabb: 'Lumberman', dunn: 'Deadwood' };
</script>

<div class="bar">
  <button class="ghost" onclick={() => (seed = Date.now() >>> 0)}>New game</button>
  <span class="tally">{Object.entries(tally).map(([id, n]) => `${names[id as keyof typeof names]} ${n}`).join(' · ')}</span>
</div>
{#key seed}
  <Bingo {seed} {players} {names} moods={{ gaylord: 'nervous' }} onend={(w) => (tally = { ...tally, [w]: (tally[w] ?? 0) + 1 })} />
{/key}

<style>
  /* (In the top-left corner, clear of Ellie's sign: the table keeps the whole screen.) */
  .bar {
    position: fixed;
    top: 0.3rem;
    left: 0.3rem;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.3rem;
    align-items: center;
    font-size: 0.7rem;
  }
  .bar button {
    padding: 0.15rem 0.4rem;
    font-size: 0.7rem;
  }
  .tally {
    color: var(--grey);
  }
</style>
