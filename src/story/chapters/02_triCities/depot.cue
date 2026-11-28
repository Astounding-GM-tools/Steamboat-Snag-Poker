# The coal depot at Rock Island
// Friendly, on strike, and the union’s chest on the table. Nobody says what it’s for, and the coal
// turns up all the same.
// Conditions: at the gate (the talk before a game), first visit, even hand, paid (enough into the
// chest), last hand, folded (you folded out of the hand).
// “I’ll sort out (a snag), Captain” is said from the code, for whoever fixed one, before these.

## On the deal: at the gate, first visit

MICK
Been a while! Ain’t seen the Best Intentions since last summer. Where’s Bill?
+ Family

YOU
Family business.

MICK
Left you in charge, did he? Wise man. Ain’t got no coal to sell you, though. Strike’s on, see.
+ Leave [leave] -> end
+ Snag? -> friendly

=== friendly
MICK
Can’t decline a friendly game to pass the time, right, fellas? Nothing much else to do around here, with this striking business.
+ Deal [snag] -> end

## On the deal: at the gate, not first visit

MICK
Welcome back, Captain. Strike’s still on. Fancy a game to pass the time?
+ Leave [leave] -> end
+ Snag? [snag] -> end

## On the Flop: not at the gate, even hand [one of]

MICK [aside, once: sixteenTons]
You load sixteen tons, and what do you get?

// The joke is the Captain’s answer.
TOMMY [aside, once: striking]
How do I look, Captain?
+ Good
+ Striking

TOMMY [aside]
Coal’s getting expensive, I hear. No better upriver.

## After the hand: not at the gate, paid

MICK
What do you know. Coal’s spilling over down by the tipple. Big mess.

TOMMY
Wish someone would get that spill gone. We sure can’t. We’re on strike. Can’t do nothing about it.
+ Leave [leave]
+ Take [take]

## After the hand: not at the gate, not paid, last hand, first visit

MICK
Good game, Captain. Come by any time. We’re not going anywhere.

## After the hand: not at the gate, not paid, last hand, not first visit

MICK
Good game, Captain. Any time. We’re not going anywhere.

## After the hand: not at the gate, not paid, not last hand, folded

MICK [aside]
Folding, Cap’n? You wouldn’t be… letting us win, now would you?

## After the hand: not at the gate, not paid, not last hand, not folded [one of]
// The chest’s thanks, if it’s had your money.

TOMMY [aside, when: lost]
Funds for the strike chest! That should last us another day or two.

TOMMY [aside, when: lost]
That’s the week’s bread and beans. Much obliged, Captain.

TOMMY [aside, when: lost]
The union thanks you, Captain.

## After the hand: not at the gate, not paid, not last hand, not folded [one of]
// And if it hasn’t.

MICK [aside, when: won]
Well played, Captain.

MICK [aside, when: won]
Ah. You win some, you lose some.

MICK [aside, when: won]
Easy come, easy go.
