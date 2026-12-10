/**
 * Prices on the table, shared by the tables: a sum in words (dollars, or in
 * Morag's lessons, buttons: for a screen reader, and the talk), and the word on
 * the white button for the move you're about to make, with what it costs (drawn
 * as coins: CostStack).
 */
import { t } from '../i18n';
import { dollars } from './format';

export type Currency = 'buttons' | undefined;

/** A sum in words: dollars, or in the lessons, buttons. */
export const moneyText = (n: number, currency: Currency) => (currency === 'buttons' ? t(n === 1 ? 'money.button' : 'money.buttons', { n }) : dollars(n));


export interface Move {
  /** Making your hand on the River. */
  composing: boolean;
  /** Facing a raise: match it. */
  answering?: boolean;
  /** Cards tapped to swap. */
  swaps: number;
  /** What the move costs, and what you have left to put in (a price beyond it is everything: all in). */
  cost: number;
  left: number;
  currency?: Currency;
}

/**
 * The white button: Play hand, Match, Swap or Call, and what it costs (shown as a little stack of coins, CostStack,
 * not a figure); All in (with nothing left, you just stay in: Check).
 */
export function moveLabel({ composing, answering = false, swaps, cost, left }: Move): { label: string; cost: number } {
  // (Nothing left to put in: a swap still says it's a swap.)
  if (cost > left) return left > 0 ? { label: t('draw.allIn'), cost: left } : { label: swaps ? t('draw.discard', { n: swaps }) : t('draw.check'), cost: 0 };
  if (answering) return { label: t('hr.match'), cost };
  if (composing) return { label: t('draw.play'), cost: 0 };
  return { label: swaps ? t('draw.discard', { n: swaps }) : cost ? t('draw.call') : t('draw.check'), cost };
}
