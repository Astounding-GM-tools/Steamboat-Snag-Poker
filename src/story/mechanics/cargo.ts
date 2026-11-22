/**
 * The hold: crates of goods, salvaged from the river or bought, carried to where they fetch most.
 * South of the rapids it's farm goods (bourbon, corn, cotton, tobacco), cheap here and dear
 * upriver; north of them, mills and works (woven cloth, sewing machines), dear here; and Muscatine's
 * pearl buttons sell well both ways. Chapter one has one market, the Tri-Cities' Exchange: what's
 * bought there sells higher only in chapter two's markets, upriver.
 */

export const GOODS = ['bourbon', 'corn', 'cotton', 'tobacco', 'hides', 'cloth', 'sewingMachines', 'pearlButtons'] as const;
export type GoodId = (typeof GOODS)[number];

/** A crate in the hold: its good, and whether it was fished out of the river. */
export interface Crate {
  good: GoodId;
  salvaged?: boolean;
}

/** What the hold carries, salvage and bought goods together, by its tier: 6, then 12, then 24 crates. */
export const HOLD_SIZES = [6, 12, 24] as const;
export const holdSize = (parts: { hold?: number }) => HOLD_SIZES[parts.hold ?? 0] ?? HOLD_SIZES[0];

/** A market's prices, by good: what it sells a crate for (if it sells that good, and how many crates it has), and what it pays for one. */
export type Market = Partial<Record<GoodId, { buy?: number; stock?: number; sell: number }>>;

/**
 * The markets, by place. The Tri-Cities sell their own farm goods (a few dollars over what they'll
 * pay back) and pay well for what comes from upriver. A salvaged crate fetches what its good does:
 * $8 to $12 here, $10 on average.
 */
export const MARKETS: Record<string, Market> = {
  triCities: {
    bourbon: { buy: 14, stock: 3, sell: 11 },
    tobacco: { buy: 13, stock: 3, sell: 10 },
    cotton: { buy: 12, stock: 3, sell: 9 },
    corn: { buy: 11, stock: 3, sell: 8 },
    hides: { sell: 8 },
    cloth: { sell: 10 },
    sewingMachines: { sell: 12 },
    pearlButtons: { sell: 12 },
  },
};

/** What turns up in the river: any good at all (a wreck's from anywhere). */
export const SALVAGE_GOODS: readonly GoodId[] = GOODS;

/** What a market pays for a crate of it (nothing, where it isn't bought). */
export const sellPrice = (market: string, good: GoodId) => MARKETS[market]?.[good]?.sell ?? 0;
/** What a market asks for a crate of it, if it sells that good. */
export const buyPrice = (market: string, good: GoodId) => MARKETS[market]?.[good]?.buy;
/** What the whole hold would fetch at a market. */
export const holdWorth = (cargo: Crate[] | undefined, market = 'triCities') => (cargo ?? []).reduce((n, c) => n + sellPrice(market, c.good), 0);
/** The crates a market has to sell, one entry a crate (bourbon, bourbon, corn, …). */
export const stockOf = (market: string): GoodId[] => GOODS.flatMap((g) => Array.from({ length: buyPrice(market, g) === undefined ? 0 : (MARKETS[market]?.[g]?.stock ?? 1) }, () => g));
/** The goods a market sells, in its own order. */
export const forSale = (market: string) => GOODS.filter((g) => buyPrice(market, g) !== undefined);
