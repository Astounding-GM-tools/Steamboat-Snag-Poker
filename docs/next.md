# For the morning

## 2026-12-07

1. **A full playthrough on the phone**, Muscatine up through the rapids. Watch for: the crossings in the Tri-Cities (by entry points now: no sharp turns?), the Derry Belle as a set piece (your stack the morning's Power; Trust and Charm kept between evenings; the Passengers talk when it ends with none on your side), the spoken captions over the chart (one at a time, timed), the smoothed climb up the rapids, the titles on the chart, Gus after a river snag (and a lost crate's).
2. **Launch day:** "Reload game (dev)" and "Restart Story (dev)" show only on a device that has opened the game with `?isDev` (`?isDev=0` forgets it); take them out or leave them hidden. Push.

**Before launch: chapter one's words.** Checked against the game (2026-12-07); what's still marked a draft, or never worded:
- **Bingo's verdicts and false calls** (src/ui/bingo/Bingo.svelte, written into the component, not en.ts): "That’s you, Captain. Get your hat." / "Bingo, {name}. Not today, Captain."; "{name} cries Bingo! Not so." / "Not so, Captain. Mind your sheet." Keep, or reword.
- **Aunt Callie, noon, the first visit** (noon.cue): "Whoever wins this table. Or if I win it myself, the runner-up." Said before a bingo noon too (Gaylord at the table): it still holds (the bingo's winner goes up), so maybe fine.
- **Aunt Callie, Snag again** (noon.cue, marked a draft): "Captains only, today. Just how I like it. Anyone for bingo? No? Good. Snag, then."
- **The Help Wanted ads** (en.ts `jobs.*`, marked drafts): raft herding, cattle freight, the mail run, salvage.
- **Willie on the helm** (crew.cue `gossip helm`, a draft): "She's heavy on the wheel, Captain. Takes all my weight to bring her round, and then some."
- **My "wins the hand" lines** at a table with no pot (en.ts `hr.*.hand`).
- **Larger copy, marked drafts:** the Tri-City Times' headlines (gazette.ts), the crates' log lines (log.ts), the tutorial's snag lesson (tutorial.cue), the Belle cast's blurbs (en.ts).

Done: Gaylord's thanks at Bettendorf ("I am in your debt, Captain. But don’t expect easy winnings."); "She said bingo" is gone from the game.

Maybe, if wanted: the cattle-ferry job actually running her across to the Iowa bank and back (today the job sails her to the ferry landing).

Done (2026-12-06/07): talk out of the table; the Derry Belle (lines, quips, stacks, Trust via Finlay, snags kept between evenings); the climb's course smoothed; the Tri-Cities crossings (places moved, entry points); spoken captions over the chart as conversations.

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
  - Maybe mix up the deck game's reports: one a hand (after an answer, on to the deal), so the whole picture means lasting at the table. Kept as is for chapter one (the author, 2026-12-07).
- **Lane calls:** back in a later chapter, made engaging (`StoryDef.laneCalls`).
- **Locked snags:** an idea, set aside. Snags that can't be played, only raise the ante. The strike pamphlets are a candidate.
- **Aunt Callie's snags, knocked out on the Long Reach:** they leave with her, and she comes back clean for the next push. Kept on purpose: it's what makes the Long Reach easier for a captain who doesn't make it on the first push.
- **The Mercantile's docking fee, and a Tri-Cities mini-map:** for chapter two or three.
