# The Derry Belle
// Captain Jack Voss and his passengers, Finlay and Morag, of an evening (docs/bingo.md).
// The author's lines; Voss's "Time to call it a day" and Morag's Passengers exchange as drafted earlier.
// Conditions: first hand, first visit, in-laws won (the game ends with neither Trust nor Charm on your side), last hand, busted (out
// before the last hand, Trust or Charm still on your side); and who holds
// Trust or Charm now (morag trusts, finlay hands trust, morag charmed, finlay trusts, finlay charmed, voss charmed).

## On the deal: first hand, first visit

VOSS
Captain! Jack Voss, of the Belle. Come aboard.

These are my esteemed passengers, Finlay and Morag. Close friends of the owner of the Semper May Belle Line, on whose behalf I am taking them up to Dubuque.

## On the deal: first hand, not first visit

VOSS
Welcome back aboard! Deal the good Captain in, Morag.

// As Trust or Charm comes to them: a word from whoever has it (each line once an evening). The author's lines.

## After the hand: morag trusts

MORAG [aside, once tonight]
So you weren’t bluffing! Well played, Captain.

## After the hand: finlay hands trust
// (Finlay, charmed, passes the Captain's Trust on to her: a token of affection, freely received.)

MORAG [aside, once tonight]
I’ll hold on to that for you, dear.

## After the hand: morag charmed

MORAG [aside, once tonight]
A quick smile and a keen wit. I must applaud, Captain.

## After the hand: finlay trusts

FINLAY [aside, once tonight]
A firm hand wins the round. Do you manage your boat as deftly?

## After the hand: finlay charmed

FINLAY [aside, once tonight]
You sport a handsome game, Captain.

## After the hand: voss charmed
// (The wrong man: gracious, and unmoved.)

VOSS [aside, once tonight]
A flattering suit of cards. The pot is yours.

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

## After the hand: busted
// Out before the last hand, Trust or Charm still on the Captain's side.

FINLAY
Unlucky in cards, lucky in love, eh?

Personally, I have not... uh, I mean... well, good night, Captain, it’s been a pleasure.
+ Good night -> end

## After the hand: last hand, not in-laws won

VOSS
Time to call it a day.
+ Good night -> end
+ Well played -> end

## Over the map: passengers
// The in-laws come aboard.

YOU
I would be honored to take you up. No charge.
