<script lang="ts">
  /**
   * The answers to a line, in the two-button row (ActionBar), the same wherever a conversation is: at a table
   * or over the chart. Two: black and white. One: the whole row. More, the last two short (Pass, Deal): those
   * keep the row and the rest stack just above it, one to a row. More, or too long for half the row: stacked
   * over it, short ones in pairs, the last (white) nearest the thumb. (Its root nodes are the row's buttons.)
   */
  import { t } from '../i18n';
  import type { Reply } from './Speech.svelte';
  import { replyRows, SHORT_REPLY } from './talk';

  interface Props {
    replies: Reply[];
    onanswer: (reply: Reply) => void;
    /** Nothing to answer yet (a line that waits for cards tapped). */
    disabled?: boolean;
    /** Two that would be cut off side by side on this screen (the caller measured): stacked instead. */
    stacked?: boolean;
  }
  let { replies, onanswer, disabled = false, stacked = false }: Props = $props();

  const label = (r: Reply, i: number) => r.label ?? (replies.length === 2 && i === 0 ? t('talk.decline') : t('talk.agree'));
  const first = $derived(replies.length - 2);
  const rowOfTwo = $derived(replies.length > 2 && !stacked && replies.slice(-2).every((r, k) => label(r, replies.length - 2 + k).length <= SHORT_REPLY));
</script>

{#if replies.length <= 2 && !stacked}
  <!-- Two replies (black, white), or one on the whole row: nothing pretending on the black. -->
  {#if replies.length === 2}
    <button class="ghost" onclick={() => onanswer(replies[0])} {disabled}>{label(replies[0], 0)}</button>
    <button onclick={() => onanswer(replies[1])} {disabled}>{label(replies[1], 1)}</button>
  {:else}
    <button class="whole" onclick={() => onanswer(replies[0])} {disabled}>{label(replies[0], 0)}</button>
  {/if}
{:else if rowOfTwo}
  <!-- The last two keep the row (Pass, Deal); the rest, a list to read down, just above it (the caption above them). -->
  <div class="stack above">
    {#each replies.slice(0, first) as r, i (i)}
      <button class="ghost" class:long={label(r, i).length > SHORT_REPLY} onclick={() => onanswer(r)} {disabled}>{label(r, i)}</button>
    {/each}
  </div>
  <button class="ghost" onclick={() => onanswer(replies[first])} {disabled}>{label(replies[first], first)}</button>
  <button onclick={() => onanswer(replies[first + 1])} {disabled}>{label(replies[first + 1], first + 1)}</button>
{:else}
  <!-- Stacked over the row (kept its height by a stand-in), the last (white) nearest the thumb: short ones share a row. -->
  <button class="stand-in" disabled aria-hidden="true">&nbsp;</button>
  <div class="stack">
    {#each replyRows(replies) as row, k (k)}
      {#if row.length === 2}
        <div class="pair">{#each row as i (i)}<button class:ghost={i < replies.length - 1} onclick={() => onanswer(replies[i])} {disabled}>{label(replies[i], i)}</button>{/each}</div>
      {:else}
        <button class:ghost={row[0] < replies.length - 1} class:long={label(replies[row[0]], row[0]).length > SHORT_REPLY} onclick={() => onanswer(replies[row[0]])} {disabled}>{label(replies[row[0]], row[0])}</button>
      {/if}
    {/each}
  </div>
{/if}
