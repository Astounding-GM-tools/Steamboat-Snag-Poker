# The harbour master
// Muscatine’s harbour master, up on Front Street, and the dock fee for the winter.
// Conditions: at the door (the talk before a game), last hand.
// Snags a line can turn on: dock fee.

## On the deal: at the door

HARBOUR MASTER
Here to pay your dock fee, I suppose? Thirty-seven dollars. A good deal of money.
+ Pay [pay] -> end
+ Snag -> snag

=== snag
HARBOUR MASTER
Hrmpf. The River Code: can’t refuse that. But only five rounds, and whoever holds the bill after that settles it. Agreed?
+ Pay [pay] -> end
+ Deal [snag] -> end

## After the hand: not at the door, last hand
// Whoever holds the bill after the last hand settles it.

HARBOUR MASTER [you hold: dock fee]
Thirty-seven dollars, Captain. Pleasure doing business.

HARBOUR MASTER [they hold: dock fee]
Hrmpf. Mine to settle, then. Off with you.
