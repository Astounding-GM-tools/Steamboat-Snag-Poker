# The Derry Belle
// Captain Jack Voss and his in-laws, Finlay and Morag, of an evening (docs/bingo.md).
// The Captain's lines are the author's; the rest are drafts.
// Conditions: first hand, first visit, in-laws won (Trust and Charm both on them), last hand.

## On the deal: first hand, first visit

VOSS
Captain! Jack Voss, of the Belle. Come aboard.

These are my esteemed passengers, Finlay and Morag. Close friends of the owner of the Semper May Belle Line, on whose behalf I am taking them up to Dubuque.

## On the deal: first hand, not first visit

VOSS
Welcome back aboard! Deal the good Captain in, Morag.

## After the hand: in-laws won

MORAG [once tonight]
Thank you for a good game. You’re a decent player, Captain.
+ Good night -> end
+ Passengers -> offer

=== offer
YOU
Matter of fact, I am going up to Dubuque myself. I can’t offer the outstanding amenities of this fine boat, but if you would like to travel up with me, my best room is at your disposal.

MORAG
Do you really mean that, Captain?
+ No -> no
+ Yes [passengers] -> end

=== no
YOU
Forget I said anything. I would not dream of robbing you of their company.

## After the hand: last hand, not in-laws won

VOSS
Time to call it a day.
+ Good night -> end
+ Well played -> end

## Over the map: passengers
// The in-laws come aboard.

YOU
I would be honored to take you up. No charge.
