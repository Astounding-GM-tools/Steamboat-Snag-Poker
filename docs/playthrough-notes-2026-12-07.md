# Playthrough notes, 2026-12-07

Two playthroughs of chapter one, Muscatine to the top of the rapids, fresh voyages:
the author's on the phone, and Claude's in the browser pane at phone size (375 × 812).

What to watch for (docs/next.md): the Tri-Cities crossings (entry points: any sharp turns?), the Derry
Belle as a set piece (the stack is the morning's Power; Trust and Charm kept between evenings; the
Passengers talk when it ends with none on your side), the spoken lines over the chart (a caption at a
time, timed), the smoothed climb up the rapids, the titles on the chart, Gus after a river snag (and a
lost crate's), the cattle freight as the way out when broke and out of coal.

How notes are kept: what happened, where (the day, the place, the table), and what was expected.
Bugs Claude finds are fixed and committed as it goes (noted here with the commit); anything about
content (wording, tuning, the story) is only noted, for the author.

## The author's, on the phone (and a bit in the pane, it is a mix)
- Tie in Bill's game: Tie ignored, pot does not ride (but then again there is no pot). Actually not a problem at all; it just progresses. We don't need to fix anything here, but I did notice it.
- Reload game on the phone seems not to work, still old save.
- Overlaying caption over the menu, which is not nestled up to the action buttons. So I was thinking we had the old code, but it is strange, because I do get the new button texts (Free to play and no way to pay) on the main menu buttons.
- When anchoring on the river, the boat is always bow pointing upstream. Only when the gangplank is down, when it is moored on the bank or a dock, can the boat rest at 90 degrees against the current. But NEVER with the wheel towards the shore, only the bow, and only when moored on the bank or dock, never when "anchored downstream". The good thing is that we know what direction the current is flowing in, because it is in the same direction as the centreline, which we have!
- Notch on the caption moves a bit after the caption loads. Doesnt look terrible, actually, but it would look better if it either dodnt happen at all, or happened a lot slower
- Davenport Pilot Games menu option "Needs Coal" is a very big "sub-button"
- Boat moves way, way too fast when zoomed in on tri cities
- Cattle Ferry does not pay out. Not even a little game. And also: The boat does not end up on the other bank; Willie notes the job in the log, but the boat just sits on the bank. Maybe we can make the job a little game where the payout is what the captain ends the game with, but we make it so that the captain gets to play with buttons, but the cattle plays with coins. Or, perhaps even better: there is no ante at all, meaning that the captain is all in already from the first card is dealt. So the job only pays at all if the player wins; that's pretty easy and quite fun.
- Boat movement: in the hub area, the boat slides and moves sideways and even backwards; I think we need to take a few moments to turn the boat in the right direction before moving anywhere. 

### Additional authors notes
- Managed to get stuck on broke again! Did the cattle ferry, got to the mercantile, sold some valvage, and then - being stupid I guess - went to bettendorf and got fleeced by the very gamblers Steamboat Bill told me to stay away from! Reduced to $0, I again had no money to lose to the striking miners, and no more cattle freighting to do; it is gone from the menu now!
- I'm not imaginging it: there is a content shift on the Long Press Alert. Looks like the button content is changing width or something, it's pretty quick, but something is happenening there.



### What became of them (Claude, 2026-12-07)

- Bill's tie: nothing to fix.
- Reload on the phone: it does fetch the new game (no service worker, and the live site revalidates); it keeps the saved voyage, by design. "Restart Story (dev)" is now on the title menu in every build till launch (docs/next.md), to start a fresh one on the phone.
- The caption over the menu, not nestled up to the buttons: **which screen?** (The home-screen hint under the tagline, on an iPhone in the browser? Or Willie's word on the Tri-Cities page?) Not touched yet.
- Anchoring: the anchorage and the Derry Belle are anchorages now (crossing.ts, `anchored`): she lies right at the spot, bow upstream into the current. Moored at a bank or a dock, bow to the bank as before. (Seen at the Derry Belle in the pane.) Worth a look: the Davenport landing has a 90° turn set by eye; check the wheel isn't to the bank.
- The notch: it now glides to its place, slowly (1.2 s), once the caption's up, instead of jumping as the table settles.
- "Needs coal" on the Pilot Games: small, in two short lines, not a button as big as the rest.
- Too fast across the Tri-Cities: a steady pace now (140 map px a second), so a long way takes longer (up to about 26 s), not a fixed few seconds.
- Sliding sideways and backwards: she backs off her berth stern first, turns in the water to face her way, steams along it bow first, and comes in bow first. (Not watched in the pane yet: check on the phone.)
- **Squiggles in her course, Muscatine to the Tri-Cities, and the view jumping ahead of her:** rows of small hand
  nudges there each pushed further than their reach, folding the line (23 kinks over 25° on the leg). Smoothed
  now, as up the rapids, wherever small nudges cluster (sail.ts): 1 left, a real bend at an island passage; the
  line at most ~130 map px from where it was. In the pane, sailing on from Muscatine, she stayed in view
  throughout (the camera re-aims when her heading swings: the squiggles swung it). Worth a look on the phone.
- **Chapter One** lettered on two lines ("Chapter / One"). "Grease and Sand" is lettered in the middle of the
  next view the chart slides to: with the view jumping ahead, that was ahead of her; it should land now. Not
  yet seen in the pane.
- Stuck again, broke (the card sharps at Bettendorf): the cattle freight, once found, now comes back three days after a run, without Willie having to find it again (it was gone till the next evening at anchor). The first time is still found by anchoring of an evening.
- The cattle ferry, no pay and no crossing: **a design choice for you** (a little game: buttons against coins, or all in from the first card, paid only if won?). Not touched yet.

## Claude's, in the pane

Started at the rapids (the dev jump "The Rapids: Moline Chain"), at phone size. Hands played by a helper
that checks and calls and picks the best hand at the River (it never swaps: a weak captain, so losses here
say nothing about tuning).

- **The way up from Davenport:** smooth; Willie's log as she goes ("We are under steam, headed up.", "Mr.
  Klemm says this will be a hard day.").
- **The story's title lettered over Davenport** ("The Best / Intentions"): a dev-jump artefact (the jump's
  state has never lettered it, so it's done at the first camera slide); in a real voyage it's already on the
  chart out of Muscatine. It fits the phone's width now. Low priority; not fixed.
- **The Moline chain (Molly):** Aunt Callie's "every pound of steam" and Gus's "Every push burns a load" before
  the deal; the climb's lines on a win ("The wheel bites! Up she goes.", "A boat's length gained!", "She
  claws up another yard!", "She gains! A little further up."). Between pushes, Gus: "Spent a load of coal,
  Captain. 5 left." and "Halfway up the chain, Captain!", at the table, and the next push went on by itself.
  Cleared on the second push; Aunt Callie: "And that's the Moline chain passed. That was the easy one." Log:
  "We passed the Moline Chain. Spent two loads of coal." All as it should be.
- **On to Campbell's chain:** about 36 s of steaming; Aunt Callie: "Campbell's chain up ahead. Louisville and
  Little Eagle broke up here, on the standing wave." Playing it (Campbell and Duckie): snags piling up on
  the Captain (two Busted Boilers, Fatigue), as losing hands go.
- (Checked earlier today: Aunt Callie at Hampton, four captions, timed; the Long Reach's table follows.)

- **The end of a push at Campbell's:** the fork now plays as a conversation over the chart: Gus, "Halfway up
  the chain, Captain!", answered Turn back | Push again; the boat in view above it. Push again: straight back
  to the table, another load burned. Works.
- **Question for you: the coal count at the fork.** Over the chart a conversation hides the status bar, so the
  Captain decides to push again or turn back without seeing how much coal is left (the old page showed it).
  Gus says it between pushes at the table ("Spent a load of coal, Captain. 5 left."), but not at the fork.
  Either the status bar stays up over conversations on the chart, or Gus's line at the fork says the coal.
  **Done (the author's choice):** the status bar (the day and the figures) stays up over every conversation on
  the chart.

Stopped here for the day (usage). Still to do in the pane: Campbell's cleared, the Long Reach with Aunt Callie
at the wheel, and the top (LeClaire, the chapter's end).
