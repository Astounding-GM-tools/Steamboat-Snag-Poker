# The Captain's Questions (draft)

The deck game is where the Captain gets the crew's reports. At the deal of each hand the Captain may ask one of them something, or just say **Deal**. Three hands, so up to three questions an evening, each crew member once. Nothing is said unless asked: no nagging, and a player who doesn't want to hear any of it never has to.

Every line below is a placeholder, for you to rewrite.

## How it plays

At each hand's deal, reply chips for whoever hasn't been asked tonight, plus Deal:

> **Willie, any news?** · **Mr. Klemm, the engine?** · **Lars, the furnace?** · **Deal**

One answer, then the cards come round. Each crew member's mood (portrait and words) follows something on the boat:

| Who | Follows | Levels |
|---|---|---|
| Gus | the engine's level | 0 not living his best life · 1 right as rain · 2 ecstatic |
| Willie | the rudder's level | 0 nervous · 1 his usual self · 2 confident |
| Lars | the boiler, perhaps | nobody can tell: notes, or Norwegian after a week |

## Gus: the engine

He's proud and evasive, but he never lies. At level 0 it should be plain that not everything is fine.

**Level 0** (one an evening, in turn):
- "She runs, Captain."
- "She's running. I'm listening to her."
- "She's doing what she can."
- "Ask me tomorrow, Captain."

**Level 1:**
- "Right as rain, Captain. Hear her?"
- "Sweet as you like."

**Level 2:**
- "Captain, she purrs. New bearings, a true shaft. I could weep."
- "Listen to that. Just listen."

No confession scene: the Captain can ask, and Gus answers with pathos. That's enough.

## Willie: news and work

His answers are the gossip we already have (crew.ts `GOSSIP`: whatever's true just now, one a night in turn). His mood follows the rudder:

- **Level 0:** a little lost. "Who's minding the wheel, Captain? Just asking."
- **Level 1:** his usual self.
- **Level 2** (the helm overhauled): chipper. "She steers like a dream, Captain!"

## Lars: the furnace and the coal

Musical notes for the first week, then Norwegian. He's part of the conversation in his way; it doesn't help much.

- Coal plenty: ♪ ♫ ♪ → "Det går fint." (It's going fine.)
- Coal low (2 or less): ♫ ♪ ? → "Lite kull, kaptein." (Little coal, Captain.)
- Bunker empty: ♪ … → "Ovnen er sulten." (The furnace is hungry.)

## Decisions for you

1. **The engine at 0 after The Sandbar.** Gus's engine work then adds nothing to Power: a fresh crew's dawn Power goes from about 18 to 12 until it's mended. The overhaul ($60) takes it to 2. Should there also be a cheaper repair back to 1, at the Chandlery, or by Gus himself after the confession?
2. **How The Sandbar breaks it.** Does it happen when she runs aground, or when a particular snag (the Twisted Crankshaft?) is lost to it?
3. **One question per hand**, or all of them at the first deal?
4. ~~Willie's Control bands~~: settled, he follows the rudder's level, as Gus does the engine's.
