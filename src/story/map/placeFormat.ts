/**
 * Reading and writing places.json (places.ts has what they are). Kept apart from the file itself, so the
 * dev server can write the file without importing it (importing it would restart the server on every save).
 */
export type Pt = [number, number];

export interface Place {
  /** Where she lies (made fast, bow to the bank), or what the view looks at. */
  at: Pt;
  /** Moored, where the view rests meanwhile (a building on the waterfront). */
  look?: Pt;
  /** How she lies there, set by eye: turned from the reckoned berth (radians, + clockwise), and shifted (px). */
  turn?: number;
  shift?: Pt;
}

const pt = (v: unknown): Pt | undefined => (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n)) ? [v[0], v[1]] : undefined);
const round = (n: number) => Math.round(n * 10) / 10;

/** The file's places, each well formed or not set (`null`). */
export function parsePlaces(data: unknown): Record<string, Place | null> {
  const src = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const out = {} as Record<string, Place | null>;
  for (const name of Object.keys(src)) {
    const p = src[name] as Record<string, unknown> | null;
    const at = p ? pt(p.at) : undefined;
    out[name] = at
      ? {
          at,
          ...(pt(p!.look) ? { look: pt(p!.look) } : {}),
          ...(typeof p!.turn === 'number' && p!.turn ? { turn: p!.turn } : {}),
          ...(pt(p!.shift) && (pt(p!.shift)![0] || pt(p!.shift)![1]) ? { shift: pt(p!.shift) } : {}),
        }
      : null;
  }
  return out;
}

/** The places as the file keeps them: one a line, in their order, tenths of a pixel. */
export function formatPlaces(places: Record<string, Place | null>): string {
  const line = ([name, p]: [string, Place | null]) => {
    if (!p) return `  ${JSON.stringify(name)}: null`;
    const parts = [`"at": [${p.at.map(round).join(', ')}]`];
    if (p.look) parts.push(`"look": [${p.look.map(round).join(', ')}]`);
    if (p.turn) parts.push(`"turn": ${Math.round(p.turn * 10000) / 10000}`);
    if (p.shift) parts.push(`"shift": [${p.shift.map(round).join(', ')}]`);
    return `  ${JSON.stringify(name)}: { ${parts.join(', ')} }`;
  };
  return `{\n${Object.entries(places).map(line).join(',\n')}\n}\n`;
}

