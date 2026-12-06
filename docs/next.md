# For the morning

## 2026-12-03

1. **A full playthrough on the phone**, Muscatine up through the rapids. Watch for: the titles on the chart ("The Best / Intentions" out of Muscatine, "Chapter One" as The Sandbar lifts, "Grease and Sand" at the next slide), how often pots ride now kickers are gone ("Pot rides", "Pot rides again"), Gus after a river snag, the cattle freight as the way out when broke and out of coal.
2. **Your words:** Aunt Callie's lines ("out of Cordova", in crew.cue, noon.cue and her card: the real Callie wasn't from there); Ellie's line at Hampton ("I'll sit in on this one…", a draft); the home-screen hint (a draft); the verdict when you take a snag ("You get the snag", and plurals).
3. **Launch day:** take out "Reload game (dev)", last thing. Push.

Later:
- **Talk out of the table** (2026-12-06): a conversation runner of its own (lines with speakers, the Captain's replies, choices, jolts, lines that close themselves), played over the chart as a story step, or handed a table's talk to run before the deal. The talk-only tables (Willie's run aground, the depot's gate, the harbour master's door) become conversations; only real games bring a table up. A contained refactor, about half a day with testing: the captions' place over the map, and keeping the table's timing (the board waits for the talk) as it is.
- The Tri-Cities paths between landings; the status bar's gauges (chapter two); the small cards on very short screens (rarer now).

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
- **Ellie at noon:** her intro still says "Whoever wins this table. Or if I win it myself, the runner-up", which doesn't fit a bingo noon.
- **The crew's questions at the deck game:** "Cards, Captain?", the chips, Gus's neutral and confident engine lines, Lars's three Norwegian answers.
- **The Help Wanted ads.**
- **Your own edits** you mentioned making today: nothing was uncommitted when I looked, so check they're saved.

## Small things



- **Before the launch:** take out the title screen's "Reload game (dev)" (it's in every build for now).

- **Bettendorf's house rule** (2026-11-30, from the phone): the game ended on a flush and a straight, with no three of a kind shown. The rule says three of a kind ends it: should a better hand end it too, or only trips? Check `wonWithTrips` against what the author means.
- **Music at Bettendorf:** the coins clink, but no music plays there now. Find out whether that changed.
- **The page shifts a little at the showdown,** most likely from a rival's hand name going to two lines. The author is tracking it down on the phone.
- **The header figures** run under the paddle wheel on docked pages with a one-line heading (left alone: minor).
- **The Chandlery** doesn't sell the hold upgrades yet (12 and 24).

## Later

- **The Tri-Cities' short paths** (the author, 2026-11-30): a web of routes between the town's places (the Davenport landing, the Mercantile, the coal depot, Bettendorf, the Derry Belle, the anchorage, the salvage camp…), so she can go from any to any by water; and the backing-out paths off each landing. Today a crossing is a reckoned curve. Plan: the paths drawn and nudged on the nudge bench (nodes at the places, a path between each pair that needs one), kept in a file beside places.json, and the sail between two places taken along the path that joins them.

- **Chapter two:**
  - The in-laws pay their way (buttons, Power and Control, a few dollars a day), and become part of the crew.
  - They come aboard from LeClaire if the Captain didn't take them on (`docs/bingo.md`).
- **Lane calls:** back in a later chapter, made engaging (`StoryDef.laneCalls`).
- **Locked snags:** an idea, set aside. Snags that can't be played, only raise the ante. The strike pamphlets are a candidate.
- **Ellie's snags, knocked out on the Long Reach:** they leave with her, and she comes back clean for the next push. Kept on purpose: it's what makes the Long Reach easier for a captain who doesn't make it on the first push.
- **Ellie becomes Callie Leach, "Aunt Callie"** (decided 2026-11-30): after Callie Leach French, a real woman pilot of the period who ran a showboat and played its calliope, so she can turn up again later in the story, at the calliope. Poetic licence: the real rapids were the LeClaire pilots' (the Long and Suiter families, J. W. Rambo). She keeps the portrait; her name and what's said about her change, and her cry at the top of the Long Reach becomes "Well, I'll be dawg-goned! We made it!" Ellie Sawyer is named across chapter one (the crew's pilot news, noon, the climb, LeClaire), so it's one pass when it's decided.
- **The Mercantile's docking fee, and a Tri-Cities mini-map:** for chapter two or three.
