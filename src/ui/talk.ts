/**
 * A conversation's way through its lines, the same at a table and over the chart: which line comes next, and
 * how an answer's rows are laid out. (The lines and replies are Speech's; who says them, and when, is the
 * caller's.)
 */
import type { Reply, SpeechLine } from './Speech.svelte';

/**
 * Where a conversation goes from line `i`: to the line named `go` (an answer's), or this line's own `next` (a
 * branch running on); else the next in order, passing branches by. -1: past the last, it's over.
 */
export function nextIndex(lines: readonly SpeechLine[], i: number, go?: string): number {
  const to = go ?? lines[i]?.next;
  return to ? lines.findIndex((l) => l.id === to) : lines.findIndex((l, k) => k > i && !l.branch);
}

/** A reply this short shares a row in a stack with the next one, if that's short too. */
export const SHORT_REPLY = 12;

/** A stack's rows, by reply index: short replies in pairs, the rest a row each. */
export function replyRows(replies: readonly Reply[]): number[][] {
  const short = (r: Reply) => (r.label ?? '').length > 0 && (r.label ?? '').length <= SHORT_REPLY;
  const rows: number[][] = [];
  for (let i = 0; i < replies.length; i++) {
    if (short(replies[i]) && i + 1 < replies.length && short(replies[i + 1])) rows.push([i, ++i]);
    else rows.push([i]);
  }
  return rows;
}
