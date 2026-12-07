# For the morning

## 2026-12-03

1. **A full playthrough on the phone**, Muscatine up through the rapids. Watch for: the titles on the chart ("The Best / Intentions" out of Muscatine, "Chapter One" as The Sandbar lifts, "Grease and Sand" at the next slide), how often pots ride now kickers are gone ("Pot rides", "Pot rides again"), Gus after a river snag, the cattle freight as the way out when broke and out of coal.
2. **Your words:** the home-screen hint (a draft).
3. **Launch day:** take out "Reload game (dev)", last thing. Push.

**Before launch: chapter one's content, all of it** (the author, 2026-12-06). Chapter two can wait for anything else; chapter one ships finished:
- **The Tri-Cities, upbound:** every line worded (the dialogue pass below: Gaylord, bingo's verdicts, false calls, Aunt Callie at noon, the Help Wanted ads, the crew's reports).
- **The Derry Belle:** Voss's welcome, Morag's line, Voss's "That's the evening", the blurb (and play it through: Trust and Charm onto the in-laws).
- **The rapids:** the climb's course on the chart is laid; smooth it (a clean curve, not dozens of slightly uneven points).
- **The Tri-Cities' short paths** between the landings (below, under Later: now for launch), and the odd jobs' routes.
- The "wins the hand" verdict lines (no pot) are drafts too.

Chapter two or later: the status bar's gauges; the small cards on very short screens (rarer now).

## Earlier

What's left after the bingo day (2026-11-27), roughly in order.

## Play it through

- **A bingo noon on the phone,** from the first visit: the Snag table dealt, the talk over the Flop, the table swept off, bingo set. And a later day's short version.
- **Bettendorf with Gaylord bound:** the conversation to *Teddy*, then **the Derry Belle** in the evening menu.
- **Aboard the Belle:** try to land Trust and Charm on the in-laws (I've only tested the Passengers question in code, not played it by hand). Six hands: is that enough to get both across? Too easy?
- **Gaylord's tenth day:** he wins at last (only covered by the tests).
- **Chapter one without the lane calls:** steam past Horse Island and the rest; she should just keep her course, debris still coming in the passages.

## Dialogue pass (the author's)

All of these are in `docs/manuscript.md`:

- **The Derry Belle:**
  - Voss's welcome.
  - Morag's "You're good company, Captain. Better than some."
  - Voss's "That's the evening, Captain."
  - Voss's blurb.
- **Gaylord:**
  - His thanks at Bettendorf ("I am in your debt, Captain…").
  - "Bingo, Captain. She said bingo. To me." for later evenings.
- **Bingo's verdicts:** "That's you, Captain. Get your hat." / "Bingo, {name}. Not today, Captain." Does Gaylord's win on his tenth day deserve a line of its own?
- **False calls:** "{name} cries Bingo! Not so." / "Not so, Captain. Mind your sheet."
- **Aunt Callie at noon:** her intro still says "Whoever wins this table. Or if I win it myself, the runner-up", which doesn't fit a bingo noon.
- **The crew's reports at the deck game:** "Reports, Captain?" and its three topics (Engine, Helm, Toil): Willie's progress on the bar, his heavy-wheel line and the odd jobs are drafts.
- **The Help Wanted ads.**
- **Your own edits** you mentioned making today: nothing was uncommitted when I looked, so check they're saved.

## Small things

- **The header figures** run under the paddle wheel on docked pages with a one-line heading (left alone: minor).
- **The Chandlery** doesn't sell the hold upgrades yet (12 and 24).

## Later

- **The Tri-Cities' short paths** (the author, 2026-11-30): a web of routes between the town's places (the Davenport landing, the Mercantile, the coal depot, Bettendorf, the Derry Belle, the anchorage, the salvage camp…), so she can go from any to any by water; and the backing-out paths off each landing. Today a crossing is a reckoned curve. Plan: the paths drawn and nudged on the nudge bench (nodes at the places, a path between each pair that needs one), kept in a file beside places.json, and the sail between two places taken along the path that joins them.

- **Chapter two:**
  - The in-laws pay their way (buttons, Power and Control, a few dollars a day), and become part of the crew.
  - They come aboard from LeClaire if the Captain didn't take them on (`docs/bingo.md`).
- **Lane calls:** back in a later chapter, made engaging (`StoryDef.laneCalls`).
- **Locked snags:** an idea, set aside. Snags that can't be played, only raise the ante. The strike pamphlets are a candidate.
- **Aunt Callie's snags, knocked out on the Long Reach:** they leave with her, and she comes back clean for the next push. Kept on purpose: it's what makes the Long Reach easier for a captain who doesn't make it on the first push.
- **The Mercantile's docking fee, and a Tri-Cities mini-map:** for chapter two or three.
