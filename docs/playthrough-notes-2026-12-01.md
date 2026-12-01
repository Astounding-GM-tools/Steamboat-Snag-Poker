# Playthrough Notes
## December first 1926

Noting down minor issues as I spot them

1. Content Shift
The two-line hand description in the opponent's area shifts the content slightly. Giving the area a fixed min-height should solve that.

2. Accessibility pass
Keystrokes shortcuts and aria-labels on all interactions would do it.

3. Double tap
When clicking next or some other reply on a dialogue option, it is easy to also click the button that appears after it/replaces the next button. That can lead to unintended checking. So the Action Button after a Next button should always be a long press, to avoid this.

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

Related note: I made it to Sandy after not getting the first salvage, so I have a snag aboard and a very shallow purse. We should fix that too: the engine is level 1 upon leaving Muscatine, so strenght should be pretty OK, even if I loose a salvage game or two: it is Sandy that grinds the engine down to level 0; so we are not that weak when we first encounter The Sandbar. Otherwise we don't have any chance to beat Sandy on day one, perhaps not on day 2 either, and we dont want that.

9. Button text says "Check" when swapping
Some times, when I tap my cards to swap, the button text still says "Check". I still get to swap the cards, so the text is just misleading. Seems to happen all the time, actually, maybe I just ignored it before because there were bigger issues to handle. 

10. Request lockscreen
On travel segments, the screen will often dim because of inaction, but that is because I the game has some slow passages once in a while, or perhaps it just that the player is thinking about the next move. So we should request screen lock so the screen does not dim and then lock up in the middle of scenes and rounds.

11. Pan and zoom on Tri