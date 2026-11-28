# Cue scripts

*The format as built (the reader: `src/cue/parse.ts`; this game's side of it: `src/story/cue.ts`; the bench: /dialogue.html). Chapter one's table talk is in cue files, one per table, beside each place's code: Muscatine (`bill`, `harbour`, `underway`), the Tri-Cities (`bettendorf`, `depot`, `derryBelle`), the rapids (`noon`, `climb`); Morag's lessons (`tutorial`); and The Sandbar (`characters/sandbar`). the captions over the map between tables in the files of their places, and the Tri-Cities' own (`triCities`). Gaylord's lines in the files of the tables he's at (`noon`, `bettendorf`, `breakfast`). The crew's talk at the deck game is in `characters/crew.cue`, as named lines, the crew's code choosing which. Every word said at a table or over the map is in a cue file.*

An actor's cue script held their own lines and the few words before each, their cue. Here a **cue file**
(`.cue`) holds the conversations of a scene, written as a play: who speaks, what they say, what you
can answer, where it goes from there. The game reads the file as it is. What you edit is what's played.

It should serve:

- **This game.** Every conversation at the table and over the map, out of the TypeScript and into files
  the author edits directly.
- **A play.** *Hamlet* tapped through on a phone, a line at a time. Pick a part, and that part's lines
  are yours: they wait for you to say them (or to tap for a hint), which is how actors learn lines.
- **Anything taught by dialogue.** A teacher, a question, answers that branch into explanations. An AI
  could write a curriculum in it; it's plain text with a few marks.

The format knows nothing of Snag Poker. A game brings its own **conditions** (when a section is said)
and **tags** (what a line does at its table); the reader passes them through by name.

## The marks

It's [Fountain](https://fountain.io), the plain-text screenplay format, for speech; and a little of
[Ink](https://www.inklestudios.com/ink/) for choices and jumps.

| Write | Means |
|---|---|
| `# The Derry Belle` | The file's title. |
| `## On the deal: first hand, first visit` | A **section**: said at a moment (before the colon), when its conditions hold (after it, comma-separated; `not` in front for the opposite). The game names its moments and conditions. |
| `MORAG` | A **speaker**: a name in capitals on a line of its own. The game maps names to its characters (`MORAG` → `morag`, `YOU` → you). |
| The lines under it | What they say. A blank line between two paragraphs makes them two **beats** (said a moment apart). |
| `(nervous)` alone under the name | How the whole speech is said (Fountain's parenthetical). Here, the speaker's face. |
| `(nervous) She runs. I think.` | A **direction** with words after it: the game decides what it does. Here, the line used instead when the speaker's nervous. |
| `{coal}` | A **placeholder**, filled in by the game when the line is said (`3 left`). |
| A paragraph before a section's first speaker, or one starting `!` anywhere | **Narration** (an action line, in Fountain): a stage direction in a play; the narrator over the map. (After a speech, a blank line and more words are the same speaker's next beat, so narration there needs the `!`.) |
| `MORAG [once, aside]` | **Tags** after the name: the game's (said once a voyage, a short remark). Unknown tags are an error, not ignored. |
| `+ Good night` | A **choice**, under the line it answers. `+ Good night -> end`: ends the conversation. `+ Passengers -> offer`: jumps to the part named `offer`. `+ Yes [passengers] -> end`: with a tag the game acts on. |
| `=== offer` | A **named part**, reached only by jumping to it. Its lines run in turn, and the talk ends after its last one unless it says `-> somewhere`. Everything after a section's first part is in a part: to come back to lines after a branch, make them a part too and jump to it (the end of Morag's lesson on the hands, `=== quads`). A jump to a part whose lines aren't said (a `you hold:` that doesn't hold) ends the talk. |
| `-> really` | Jump, after a line. `-> start` is the section's first line; `-> end` ends the talk (in a part; in the main run of a section, an answer ends it). |
| `// note` | A note to the author; not read. |

That's all of it. Everything else is the game's tags and conditions, each listed in one place in code
with what it does, so a typo is caught when the file is read, with its line number.

## This game: the Derry Belle

Today `derryBelle.ts` mixes the evening's rules (who's aboard, who holds the snags) with what's said.
As a cue file, what's said is this, and the code keeps only the rules: it tells the reader which
conditions hold (`first visit`, `in-laws won`, `last hand`).

```
# The Derry Belle

## On the deal: first hand, first visit

VOSS
Captain! Jack Voss, of the Belle. Come aboard.

These are my wife’s people, Finlay and Morag. Bound for Dubuque, for the President’s rally.

## On the deal: first hand, not first visit

VOSS
Back again, Captain? Deal her in, Morag.

## After the hand: in-laws won

MORAG [once tonight]
You’re good company, Captain. Better than some.
+ Good night -> end
+ Passengers -> offer

=== offer
YOU
Matter of fact, I am going up to Dubuque myself. I can’t offer the outstanding amenities of this fine ship, but if you would like to travel up with me, my best room is at your disposal.

MORAG
Do you really mean that, Captain?
+ No -> no
+ Yes [passengers] -> end

=== no
YOU
Forget I said anything. I would not dream to come between you lovely folks and your son-in-law.

## After the hand: last hand, not in-laws won

VOSS
That’s the evening, Captain.
+ Good night -> end
+ Well played -> end
```

Sections that hold at the same moment are said one after the other, in the file's order (the first
three above, on a first visit with Finlay aboard). Where the caption goes is no longer the script's
business: the table decides from who's speaking and what they ask.

## A play: Hamlet

Fountain's own layout, so a play can be pasted in nearly as printed. A section per scene; its condition
is only the scene's name, so a reader can be taken to it.

```
# Hamlet
// Shakespeare, the Second Quarto and First Folio, modern spelling.

## Act 1, scene 1: Elsinore. A platform before the castle.

Francisco at his post. Enter to him Bernardo.

BERNARDO
Who’s there?

FRANCISCO
Nay, answer me. Stand and unfold yourself.

BERNARDO
Long live the King!

FRANCISCO
Bernardo?

BERNARDO
He.

FRANCISCO
You come most carefully upon your hour.
```

Read through, it's the play, a speech at a time. **Played as Francisco**, his lines are yours: the
caption at the foot of the screen waits for you, blank, while you say the line aloud; a tap shows it
(or its first words, for a hint) and on it goes to Bernardo. The same file serves both.

## Taught: a lesson

The same marks; a wrong answer jumps to its explanation and back.

```
# The Elizabethan stage

## Lesson 1: the theatre

TEACHER
Where did the groundlings stand?
+ In the yard -> right
+ In the galleries -> galleries

=== galleries
TEACHER
The galleries were for those who paid more, and sat. Try again.
-> start

=== right
TEACHER
In the yard, around the stage, for a penny.
```

(`start` is always the top of the section.)

## This game's side

- **Moments:** `On the deal`, `On the Flop`, `On the Turn`, `On the River`, `After the hand`, `When you stand pat`.
- **Conditions:** each place names its own, in its code and in a note at the top of its file (the Derry
  Belle: `first hand`, `first visit`, `in-laws won`, `last hand`). A section whose
  conditions all hold is said; several at the same moment, in the file's order.
- **Line tags:** `aside` (a short remark: a quip, if a rival says it with nothing to answer), `once`
  (said once a voyage; `once: key` to name it, `once tonight` for once a day), `when: lost` (only after
  that outcome of the hand: `won`, `lost`, `dumped`, `kept`, `wonAll`, `lostAll`; or either of two, `won or lost`), `jolt`, `show`, `dealing`.
- **Line tags, moves:** `move: J K` waits for those cards tapped and the white button (a rank any
  suit, `4c` only itself); `move: pat` for standing pat, `move: fold` for the black button, `move: help`
  for How it works opened and closed again. Made early, while the line's answers still stand, the move
  skips past the line that would have asked for it. `show me: Ah 5h`: tap those to see what they make,
  without playing them (the answers wait till you have). `stays`: no timer; it waits.
- **Line tags, snags:** `you hold: dock fee` and `they hold: dock fee`: said only while that snag is
  with you, or with them. The place's code names its snags, and its file's notes list them.
- **Section tags:** `[one of]` after the heading: the section says one of its speeches, not all of them,
  the place's code picking which (by the day's luck, a different one each hand; Sandy's in order, in rotation, or from a shuffle, by the moment). `[in turn]`: its
  first speech the first time, the next the next, and none past the last (Ellie's marks on the
  climb). On the bench, both play all of their speeches in turn, to read them through.
- **Manners:** `(nervous)`, `(confident)` or `(neutral)` alone under the name: the speaker's face.
- **Lines from the code:** a few are built from the game, not written: Gaylord's at the saloon (his
  own, in `characters/gaylord.ts`) and "I'll sort out (a snag), Captain" at the depot. The place's
  code adds them to what its file says, and its file's notes say so.
- **Answer tags:** one at most, the thing the answer does at the table (`[passengers]`).
- **Directions:** `(nervous)` and `(confident)`, the crew's moods. Narration isn't said at the table yet.
- **Speakers:** by the names the player sees: what a character is called (`MICK`, `BILL`), their name
  (`MORAG`) or its first word (`LENNY`); `WILLIE`; `YOU`. (The game's own id works too: `FOREMAN`.) A name
  two characters answer to, or one nobody does, is a mistake.

Any other moment, condition, tag or direction is a mistake, reported with its file and line, on the
bench and in the tests.

## Over the map

Between the tables, the crew have their say over the map: a caption, by its name.

```
## Over the map: swept back

ELLIE
Nobody gets it every time, Captain. Same time tomorrow.

GUS
You’ll make it up next time, Captain. If you have more power.
```

The heading names the caption, and only that; the place's code calls for it by that name (`mapLines(CLIMB,
'swept back')`), when it's time, and fills its `{placeholders}`. Each paragraph is a line of the caption;
one with no speaker is the caption's own words (narration). There's nothing to answer over the map: no
answers, parts, jumps, tags or directions. A place lists its captions in `cues.ts`, and each must be in
its file.

## Named lines

Where a place's code does the choosing (whatever's true tonight, whose trade a broken snag is, Lars's
first week), its words can still live in the file, each by a name:

```
## Line: gossip strike chest

WILLIE
Rourke says the strike chest is running low.
```

The code calls for it by that name (`namedLine(CREW, 'gossip strike chest')`) and puts it where it goes.
A named line is one speech, with its tags, moods and `{placeholders}`, but no answers, parts or jumps. It
may leave out its speaker (a paragraph under the heading, with no name) when the code says who: "Cards,
Captain?" is said by whoever's dealing. A place lists its named lines in `cues.ts`.

## Checking it

Every cue file is listed in `src/story/cues.ts` with what its place's code gives it: the conditions it
says hold, the effects of answers it acts on, its snags, the values for its `{placeholders}`. The place's
code reads its file through that list, and must say every one of its conditions, true or false (the
compiler checks).

`src/story/cueWalk.test.ts` walks every conversation in every file: every way the conditions can fall,
every outcome of a hand, wherever the snags are, whichever speech a `one of` picks and however far an
`in turn` has got; and in each, every answer, every move made early or in its time, every tap on. It
goes the way the table goes, and fails, naming the file and line, on:

- a line never said, whatever happens (a part nobody jumps to, a section whose conditions can't all hold);
- a conversation you can get into and not out of;
- an answer whose effect its place doesn't act on (a typo would otherwise do nothing, silently), or an
  effect its place acts on that no answer can give;
- a condition or a value its place gives that the file never uses, or a `{placeholder}` it doesn't fill;
- a cue file not listed in `cues.ts`.

A part's last line ends the talk (unless it jumps on), whatever else is said at that moment.

## Still open

1. ~~Sections and their conditions.~~ Settled: a section per moment and conditions, and only the
   conditions that matter to the story (an overhauled engine, Gaylord bound or free). Side plots that
   need conditions of their own (who's at the table tonight, and why not) aren't written at all.
2. **One file per place** (as now) or per chapter?
3. **Reading mode:** a play or a lesson, tapped through with no table (narration over a plain page,
   a part to play). Not built yet.
