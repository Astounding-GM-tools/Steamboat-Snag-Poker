# Playthrough Notes
## December first 1926

Noting down minor issues as I spot them

1. Content Shift
The two-line hand description in the opponent's area shifts the content slightly. Giving the area a fixed min-height should solve that. This might be easier for the user (me) to solve though.

2. Accessibility pass
Keystrokes shortcuts and aria-labels on all interactions would do it. We already did some work here, but numbers 1-2-3 to tap cards is still left to do I think, and esc to to go the menu, and others - we can discuss.

3. Double tap
When clicking next or some other reply on a dialogue option, it is easy to also click the button that appears after it/replaces the next button. That can lead to unintended checking. So the Action Button after a Next button should always be a long press, to avoid this.

This is actually worse that that: pop-up messages can appear without changing the button message. So a message appears (I got Lenny's observation on the state of the river, which we can really just remove, because he was not even at the table, and it is not explained what he's doing there, and the line is also not that good; Lenny can be a random face at the table he does not need any lines at all I think.) Anyway, the message came in, but the button was still "Check", not "next" og "close". That makes it very easy to check by accident, and that's just annoying: the danger outweighs the fun by massive margin in the case of this throwaway caption callout in particular, but we can look at the others we have too; this one certainly does not work and is not worth the confusion. Plus we are getting to be pretty content dense for a poker game.

4. Alternating button colour
On the same note, perhaps the next button and the following action button should have alternating colour schemes; I am thinking the next could be black; that should slot right in.

5. RESOLVED: Temp alerts dismissable
Strike this, it is already the case: Messages on the timeout should always be dismissable, most of them have a next button to close, but we can also make the caption itself tappable, and a tap dismissies it. This should also apply to captions that only have a single response (the ones that dont have a "reply decision")

6. Player's hand description can move up
The hand description overlaps the players coin stacks, and while that is ok, it is unneccecary: there is room above it, so we can nudge it up a few pixels, perhaps 8.

7. Dead level kickers
Kickers do apply on dead levels, but the UI don't explain why the win swings a certain way (made a screenshot of the Harbour Master game, where I tried a snag while the Harbour Master included a kicker, so he won.)
That is not a bug, it is how we intended it, but it is confusing and boring - and our "Pot rides" mechanic is so cool. So I suggest we drop kickers completely, everywhere, and let the pot always ride on even hands.

8. Debris encounters before Sandy
I just got the one salvage encounter after Muscatine, and it is a little soon after getting out of town; we could delay that another 10 seconds. But there are no mo salvage or snags between that and sandy, which we did have before; we had a nice mix if I remember correctly. Perhaps they went out with the lane calls; but we want them back; don't want to slow down too much this early in the game.

Related note: I made it to Sandy after not getting the first salvage, so I have a snag aboard and a very shallow purse. We should fix that too: the engine is level 1 upon leaving Muscatine, so strength should be OK, even if I loose a salvage game or two: it is Sandy that grinds the engine down to level 0; so we should not be that weak when we first encounter The Sandbar. Otherwise we barely have any chance of beating Sandy on day one, perhaps not on day 2 either.

1. Button text says "Check" when swapping
Some times, when I tap my cards to swap, the button text still says "Check". I still get to swap the cards, so the text is just misleading. Seems to happen all the time, actually, maybe I just ignored it before because there were bigger issues to handle. 

1.  Request lockscreen
On travel segments, the screen will often dim because of inaction, but that is because I the game has some slow passages once in a while, or perhaps it just that the player is thinking about the next move. So we should request screen lock so the screen does not dim and then lock up in the middle of scenes and rounds.

1.  Pan and zoom on Tri-Cities
When coming back to the game while being anchored downstream of Tri-Cities, I get the same pan and zoom trick as we have at Muscatine for the opening shot. We should not do that; we spent that trick: we should just open on the boat after that, and save the pan and zoom effect for chapter openings.

This also happens when selecting the Mercantile Dock from the menu.

12. Crew power level
This could be fine, actually, but worth looking into: I noticed the crew has low strength when making it to Tri-Cities. We still managed to get a few rounds in, so it is fine. But I noticed it; I don't think it is because we are tuckered out after The Sandbar, so worth looking into.

13. Coins flying offscreen
When loading the striking miners, I noticed that they pay their antes while the board is still loading, so the coins fly off-screen, and then the pot board comes in with the antes already on them. We already did reorder that, so the antes are only paid when the board has come to rest, but evidently the strikers still have the old board.

14. Comment on unreceived snag
Unless I am mistaken, Gus said "That's the stove-in plank" after a snag game (Salvage job in Tri-Cities) even though we won the round with a nice full house. We already DO have a snag aboard though, so it could be that he was commenting on the snag we already have, thinking we just received it.
Yup, I checked. That is the one we already had onboard.

15.  Snags should be called by name
Snag name and title are mixed up: We should encounter the snag "Deadhead", who has the title "Snag"; now it is the other way around. So we just flip that around, and we'll have "Sawyer takes the pot. You get the snag".
Also look at the message formatting here, with plurals et cetera. We should look at it and discuss.

16.  Menu text: Crew message overlays menu options
After the Odd Job, the menu options show, and Willie offers some insights, gossip. But Willies caption is overlaying the menu, and it is unneccecary: we can have the menu anchored to the buttons at the bottom, and Willies caption in the top aea, and they should stay clear of each other without overlap.

17.  Bettendorf: No Gaylord
I went for a game at Bettendorf, of course. But should Gaylord always be there? He'd not have any special story nodes or particular dialogue until the first Pilot Game. Speaking of which, we can say that for the case of the story, the first day the captain attends the pilot games also just happens to be the first pilot game - the river just was not traversable on the previous days. Not that we really need to put this in anywhere, it's mostly head cannon. But Gaylord should always be at Bettendorf; that is his den.

18. Game layout reverting.
Strange. Played a deck game, and noted that it had the old layout; small cards. Went to the the Chrome "reload" game (not the in-game "Reload Game (dev)" button). Then, I get the new layout... for that round only. When the next round rolls around (still the same deck game, just another round), the layout has reverted again, to the old layout with small cards. Very strange!

And it gets stranger. I try the Coal Depot next, and that also has the old layout, and worse yet: no amount of page-reloading - Chromes own and our dev button - does anything for that at all.

## Feature ideas
1. The status bar is fine. But why would we have boring text when we can have exciting gauges? Might be an idea for Chapter 2.
2. Log texts can improved in various ways: "Captain spent the evening at Bettendorf saloon. Strongbox {strongbox}."
3. Tutorial: Long Press segment
Everybody's thrown off by the long-press, and considers giving up. So we should add an  section to the tutorial where Morag explains that actions that lead to a cost or an obligation require a firm commitment; we can do something fun there I think. But also, we can build something into the regular game: se should know when a long press is abandoned, so when that happens, we can have a text appear in the centre position (probably) saying "Long press required. Hold the button firmly down to {action}." That is probably the number one obstacle to players getting on with the game.
## Status, 2026-12-02 (worked through while the author was out)

Done:
- 1 Content shift: a rival's line keeps room for two lines; your hand's name 8px higher (6).
- 2 Keys: 1 to 5 tap your cards, Esc the menu. (Aria labels not gone over again.)
- 3 Double tap: the white button must be held for a moment after a line closes, and while a remark is up over the play. Lenny's remark cut.
- 4 The talk's Next is black.
- 8 The first crate out of a town comes ten seconds later; random debris back (fixed 2026-12-01).
- 9 Swap says Swap with nothing left to put in, not Check. (If it still says Check when it shouldn't, tell me which table: I couldn't make it happen.)
- 10 The screen's kept awake while the story's up.
- 11 The pan-and-zoom opening shot only on the voyage's first day; elsewhere the chart fades in on her.
- 13 A table come up over the chart pays its antes once it's slid in.
- 14 Only a snag this table gave counts as taken.
- 15 The river's snags by name, "Snag" their title.
- 16 On the chart, the town's list sits by the buttons, the crew's word up top.
- 17 Gaylord always at Bettendorf of an evening (it was already evening-only).
- Feature 2: the strongbox in the log after Bettendorf and the depot.
- 7 Kickers dropped, everywhere (confirmed by the author): the same hand is dead level, and the pot rides.
- Feature 3: a held button let go too soon says so, over the row. (The tutorial section is the author's to write.)

Held for the author:
- 8 Weak at The Sandbar after losing a crate: the crew start at strength 18, a lost crate can cost a few. Options: the day's strength restored before The Sandbar, or a cheaper first crate.
- 12 Low strength at the Tri-Cities is by design: The Sandbar takes the engine down a tier (18 to 12); the overhaul brings it back.
- 15 The verdict's wording for snags ("Sawyer takes the pot. You get the snag"), plurals: to discuss.
- 18 Small cards: the table shrinks your cards to fit the screen, and three-seat tables (the deck game, the depot) have a tall rivals row, so on a phone they come out small. After a reload the first hand is measured before the seats fill in, so it's full size for one round. The fix is a more compact three-seat row: a layout decision.
- Feature 1: gauges for the status bar, chapter two.
