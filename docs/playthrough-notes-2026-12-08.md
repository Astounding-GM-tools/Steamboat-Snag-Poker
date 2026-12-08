# Clickthrough notes, 2026-12-08

Claude's, in the pane at phone size (375 × 812), while the author is at work. The rest of chapter one's
playthrough from yesterday (`docs/playthrough-notes-2026-12-07.md`), then the places least played.

How it was played: the dev jumps, and a helper in the page that checks and calls and makes the best hand at the
River (a weak captain: losses say nothing about tuning). With the author away, the pane's window is out of focus
and the browser throttles it to a crawl (a frame or two a second, animations frozen), so the helper ran the
page's timers off a message pump and finished animations as they started: good for the logic and the words,
**not** for judging motion. Anything about motion is left for the phone.

Bugs found are fixed as it goes. 1Password was locked, so nothing could be signed till the author was back
(the commits are listed at the foot of this file). Content (wording,
tuning, the story) is only noted, for the author.

## The top of the rapids, and the end of the chapter

- **The Long Reach** (fit crew): Aunt Callie's four lines over the chart ("That's Long Reach. Four chains…",
  "…I'll have a seat on this one…", "…what either of us wins, we both keep.", then at the table "Get a line
  ashore…"). Lost the first push (Callie: "Your ship handles like a sodden haybale."; Gus: "Spent a load of
  coal, Captain. 5 left."), cleared on the second ("Well, I'll be dawg-goned! We made it! We're above it.
  That's LeClaire, right there.").
- **The end:** on to LeClaire, docked; Willie: "Made it up the rapids, docked at LeClaire. Should be smooth
  sailing up…"; "The Best Intentions will return"; then the credits, Start again | Menu. Start again asks
  first ("Start again from Muscatine?", Keep my voyage | Start again). All works.
- **Fixed:** "Chapter Two is planned for early 2027." left "2027." alone on its line; it and the credits'
  names are balanced now. The same on the title: a tagline ("Because the River Was Made for / Poker") left a
  word alone; balanced.
- **Fixed: Pause at the table.** After a hand the black button was "Menu", a plain tap to the title: the same
  accident as the town's Menu. It's "Pause" now and held, like the town's and the river's (the League's and
  pass-and-play's too, which share it).
- **For you (content):** on the Long Reach, after the first push was *lost*, Gus says "Nearly there, Captain.
  Not much further now." Right if the climb counts hands won so far, odd after a lost push at the start of
  "four chains, each steeper than the last". Worth a look at which line plays when.
- **For you:** at the Long Reach Aunt Callie sits at the table as "Pilot" (her nick, `character.ellie.nick`),
  and her lines there have no name over them (a seat's lines point at the seat). Fine if meant; "Aunt Callie"
  would say who's at the wheel.

## Turning back, and other ways to get stuck

- **Fixed: turned back from the rapids, she stayed up on the chain.** The morning of the Pilot Games she lies at
  the Davenport landing, and the chart remembered that berth; turning back (or being swept back) moors her at the
  very same landing, so the chart saw "same berth" and never moved her: the page said the Tri-Cities while the
  chart showed her at the foot of the Moline chain under a cloud of smoke. Now the chart forgets her berth once
  she's under way, and coming back from far off (the rapids) she's simply at her berth, the view with her (from
  close by, coming in off the river, she still glides in). Seen in the pane, turned back from Campbell's chain:
  at the Davenport ferry landing.
- **For you (content): no log line for turning back.** Swept back has Willie's "Bunker empty. The river took us
  back down to Davenport."; turned back has none, so the page shows the morning's entry ("Captain won out, at
  the Pilot Games. Pilot boarded and took the helm.") or the last chain passed. A line of yours there would
  close the day.
- **For you: Power 0 at the fork.** Over the chart between pushes the status bar says Power 0 (the crew spent);
  each push starts fresh ("the crew fresh for each"), so it reads as if the next push has nothing. Maybe fine:
  Gus's line says how it went.
- Turning back, the words: Aunt Callie "That's the right call. Quit while you're still afloat." and "You know
  where to find me, should you wish to try again."; Gus "She's not too beat up, Captain.", "We should increase
  power capacity before trying again.", then the busted boiler. Then the Tri-Cities that evening: Anchor
  downstream, Bettendorf. Works.
- **Broke and out of coal (read through, not played):** never boxed in. Evenings, the anchorage is free (and
  finds work); days, the salvage camp is free (no coal) and brings crates; the cattle freight ($4, no coal)
  comes back three days after a run, and $4 covers the Mercantile's $3 fee to sell the crates. Slow, but there's
  always a way.

## The Tri-Cities, the paths less played

From the night aground on The Sandbar (dev jump), up to the Tri-Cities, then a few days in town.

- **Fixed (a dev jump, not the game): "The Sandbar, a night aground"** went back to Bill's farewell in Muscatine
  after The Sandbar (the jump never said where in the day to carry on). It carries on up the river now, to the
  Tri-Cities, as the real voyage does.
- **Bettendorf** (evening, $50): "House rule: we play till somebody wins with three of a kind…"; nobody did, so
  a draw ("…and argue about it tomorrow"), $1 up. Works.
- **The coal depot** (morning, $51): Mick at the gate ("Where's Bill?" / "Family business."), the strikers'
  game, won $49, no coal. As designed (the coal comes only for losing enough into the strike chest, and nobody
  says so). The foreman left the pamphlets aboard: "Hand Out Pamphlets" turned up in the afternoon. Works.
- **For you (spelling):** the pamphlets' line on the town menu, "Willie spends an afternoon handing out
  pamplets for the strikers": *pamphlets*. **Fixed** (typos are fair game).
- **Odd Jobs:** the Help Wanted page (mail run "Needs 1 coal", salvage free). **Salvage camp:** four pieces
  down the river (a crate lost: "It's just soggy cotton, boys." / "That got us the Stove-in Plank."; a crate
  won, "worth $11 at the Mercantile"; a deadhead; a drift pile cleared). Works.
- **For you:** with two Stove-in Planks aboard, Gus says "The Stove-in Plank wants seeing to…" (the one).
- **Anchor downstream** (evening): Willie's news of Callie Leach and the Pilot Games, the deck game ("Reports,
  Captain?"), "Cold beans for supper", and in the morning the Pilot Games on the menu ("Needs 6 coal"). Works.
- **The crossing, anchorage to the Mercantile:** the under-way page while she crosses (Pause | Skip), and she
  came in at the Mercantile. (Its motion not judged: the pane was throttled.)
- **Fixed: Pause on the Mercantile's front page.** Its black button was "Menu", a plain tap out to the title;
  it's "Pause", held, as everywhere else now (a short tap says how).
- **The Mercantile:** the Tri-City Times front page; the Exchange (sold the bourbon +$11, six loads of coal
  $60: "Close deal (−$49)", logged "Sold a crate of bourbon, bought 6 loads of coal: $49 out."); the
  Chandlery (two planks mended, $10 each, logged; the pamphlets "Not our line"); the Lunch Room (supper,
  logged "Supper at the lunch room: fried river catfish, corn bread. $4."). All work.
- **For you (small):** at the Exchange with nothing picked, the buttons are Back | Close, and both just leave.
  One would do (or the white one says what it'll do once something's picked, as now).
- **For you:** "The crew stayed aboard, playing Snag for buttons. Lars sang." is logged after every slot the
  Captain's away (evening and daytime alike), so it can come up twice a day.

## The Derry Belle, the second evening

- **First evening** (dev jump): Voss's welcome, the game; the Captain ended it holding both Trust and Charm, so
  Voss: "Time to call it a day." Right.
- **Second evening** (two days later, after salvage): "Welcome back aboard! Deal the good Captain in, Morag."
  The Captain sat down still holding Trust and Charm (kept between evenings), with the boat's own snags. Works.
- **For you (content): bust early, nothing said.** The helper was out after three hands, still holding both;
  the evening ended without a word. Voss's "Time to call it a day." is written for the *last hand*; the
  Captain out early (not in-laws won) has no line. A word of Voss's there would close it.

## Short screens, and Pause and Close

At 375 × 667 (an iPhone SE), measured (the pane wasn't painting, so no pictures):

- **The town page** fits (four options and the Pause button), but the room above the list is only
  ~110 px, and a word from the crew is ~200 px: on a screen this short it would run up over the status bar
  (not over the list). Not seen live (no word came up that morning). Part of the short-screens item for
  chapter two, I'd say.
- **The log** fits between the heading and the buttons; under it, Close; closed, Pause again. Works.
- **The title page** scrolls on a short phone: ~860 px tall at 667, ~700 without the three dev buttons (Jump,
  Restart Story, Reload), more with a saved League game (Continue). Worth a look on launch day, when the dev
  buttons go (`.short` in Title.svelte is already there for short screens).
- **Pause everywhere** is held now: the river, the town, the table after a hand and with How it works open, the
  Mercantile's front page, and the League's and pass-and-play's game ends. Esc at the table still goes straight
  to the title (a key, not a tap: left as it is).

## Not seen (the pane was throttled: for the phone)

The crossings' motion at the new pace (back off, turn, steam, land), the notch's slow glide, where "Chapter /
One" and "Grease and Sand" land on the chart, and the camera before The Sandbar.

## Committed

Left uncommitted while 1Password was locked; committed and signed when the author was back (f12d7de to 381773e).

## The author's answers (2026-12-08, evening), and what came of them

- Aunt Callie as "Pilot" at the Long Reach: fine as it is.
- The Exchange with nothing picked: one button, **Close**. Done.
- "The crew stayed aboard, playing Snag for buttons. Lars sang.": dropped (it was only ever after Bettendorf;
  the twice-a-day was the status bar still showing the night before's entry). Done.
- The crossings: still backwards and sideways at times; wants a more physical approach (a task of its own).
- The notch, "Chapter / One" and "Grease and Sand", the camera before The Sandbar: good now.
- **The cattle ferry, a game now** (the author's: no ante, the Captain all in from the first card, paid only if
  won). One hand against the herd: the Captain sits down with the stockman's dollar (nothing of the purse at
  stake), all in on the ante; won, the pot is the pay (at least the old $4); lost, nothing. Then she takes them
  across to the Iowa bank. The rest days after a run count won or lost. Seen in the pane: the herd at the
  table, a run lost, $30 untouched, moored at the Iowa bank. **Drafts, for you:** the herd's seat ("Cattle",
  "Freight", "Bound for the Davenport yards, and not keen on boats."), its face (a sleepy white-faced steer, a
  patch over one eye), the job's terms ("Paid if the hand's won · no coal"), and Willie's line for a run lost
  ("Ferried cattle across. The stockman found fault with the work and paid nothing."). Nobody says anything at
  the table: a line or two of yours (Gus? the stockman?) would give it a voice.
