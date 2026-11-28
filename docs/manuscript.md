# Manuscript: every word the player sees

Generated from the source by `node scripts/manuscript.mjs` (2026-11-28): don't edit it here, edit the
source (each line says where: the declaration, and file:line), then run it again.

How to read it: **Speaker:** the line; **You** is the player (the Captain, or Bill's First Mate before
the handover). Lines with no speaker are captions (intertitles) or log entries; *button* is the player's
reply button, *comeback* is said back to a reply. `{…}` is filled in at play (a number, a
name). Story parts come in roughly the order they're met; the dictionary (titles, buttons, names, item
descriptions, the river's calls and the log's labels) is at the end.


## Chapter one: Muscatine, The Sandbar, the river

### src/story/chapters/01_muscatine/index.ts


**NEW_FIRST_MATE**

- First Mate made Captain, and I am the new First Mate now. <sub>index.ts:21</sub>

### src/story/chapters/01_muscatine/bill.cue


**On the deal: first hand**

- **Bill:** Landed a big job. <sub>bill.cue:9</sub>
- **Bill:** Horseless carriage, up in Dubuque, bound for the World’s Fair in St. Louis. <sub>bill.cue:11</sub>
- *button* Bad <sub>bill.cue:12</sub>
- *button* Good <sub>bill.cue:13</sub>
- **You:** This is good news, isn’t it, Captain? <sub>bill.cue:17</sub>
- **Bill:** Good money. And the worst timing of my life. <sub>bill.cue:20</sub>
- *button* How so? <sub>bill.cue:21</sub>
- **You:** You say that like it’s bad news, Captain? <sub>bill.cue:25</sub>
- **Bill:** It is good news. Just the timing that’s bad. <sub>bill.cue:28</sub>
- **Bill:** Because I can’t come with. <sub>bill.cue:30</sub>
- *button* Captain? <sub>bill.cue:31</sub>

**On the Flop: first hand**

- **Bill:** Wife’s taken ill. Needs me here. So do the little ones. <sub>bill.cue:36</sub>
- *button* Bring them? <sub>bill.cue:37</sub>
- **You:** Can’t they come with us, on the river? <sub>bill.cue:40</sub>
- **Bill:** River’s no place for little ones, and she needs the doctor’s care. <sub>bill.cue:43</sub>
- **Bill:** So I’m making you captain. <sub>bill.cue:45</sub>

**On the deal: second hand**

- **You:** Me, Captain? I’m only the first mate. <sub>bill.cue:50</sub>
- **Bill:** That’s what a first mate is for. <sub>bill.cue:53</sub>
- *button* Gus? <sub>bill.cue:54</sub>
- **You:** Why not Mr. Klemm? No one knows the boat better. <sub>bill.cue:57</sub>
- **Bill:** Gus is an engineer through and through, only cares about his engine. He’d stay in port all day cleaning it if he could. <sub>bill.cue:60</sub>

**On the Flop: second hand**

- **Bill:** Anything else on your mind? <sub>bill.cue:65</sub>
- *button* Lars? <sub>bill.cue:66</sub>
- **You:** Lars, then. He’s a grown man, and stronger than anyone. <sub>bill.cue:69</sub>
- **Bill:** Lars don’t speak the language. We’re not even sure that’s his name. <sub>bill.cue:72</sub>
- **Bill:** And he’s a hopeless Snag player. <sub>bill.cue:74</sub>
- *button* Snag? <sub>bill.cue:75</sub>
- **You:** What has Snag got to do with captaining? <sub>bill.cue:78</sub>
- **Bill:** Everything. Poker is what makes the river run. <sub>bill.cue:81</sub>
- **Bill:** Every decision on the river is made over a hand of cards. Just as we’re doing now. <sub>bill.cue:83</sub>

**On the deal: third hand**

- **Bill:** Well? <sub>bill.cue:88</sub>
- *button* Willie? <sub>bill.cue:89</sub>
- **You:** Willie, then. He’s a great player, and everyone likes him. <sub>bill.cue:92</sub>
- **Bill:** Too young, and too eager. Maybe in a few seasons. Now, it’s your turn. <sub>bill.cue:95</sub>

**After the hand: third hand**

- **Bill:** Here. The dock fee bill for the winter, and fifty dollars. Enough to settle it, with a little over for food and coal. Past that, you’ll find your own cargo. <sub>bill.cue:100</sub>
- **Bill:** Mind her well, Captain. And stay away from those whiskey-swilling gamblers on the grand steamers. <sub>bill.cue:102</sub>

### src/story/chapters/01_muscatine/harbour.cue


**On the deal: at the door**

- **Harbour Master:** Here to pay your dock fee, I suppose? Thirty-seven dollars. A good deal of money. <sub>harbour.cue:9</sub>
- *button* Pay <sub>harbour.cue:10</sub>
- *button* Snag <sub>harbour.cue:11</sub>
- **Harbour Master:** Hrmpf. The River Code: can’t refuse that. But only five rounds, and whoever holds the bill after that settles it. Agreed? <sub>harbour.cue:15</sub>
- *button* Pay <sub>harbour.cue:16</sub>
- *button* Deal <sub>harbour.cue:17</sub>

**After the hand: not at the door, last hand**

- **Harbour Master:** Thirty-seven dollars, Captain. Pleasure doing business. <sub>harbour.cue:23</sub>
- **Harbour Master:** Hrmpf. Mine to settle, then. Off with you. <sub>harbour.cue:26</sub>

### src/story/chapters/01_muscatine/underway.cue


**On the deal**

- **Willie:** It’s a fine day on the river, Captain! <sub>underway.cue:7</sub>
- **Willie:** Clear water up to the Tri-Cities, Mr. Klemm says, and not a single sn— <sub>underway.cue:9</sub>
- *button* Single what? <sub>underway.cue:10</sub>
- **Willie:** Snag! We are aground, Captain! <sub>underway.cue:15</sub>
- **Willie:** Stuck fast! <sub>underway.cue:17</sub>
- **Gus:** We have run aground on a sandbar, Captain. The engine alone can’t shift us, we need shovels and poles. <sub>underway.cue:21</sub>
- **Gus:** Pray that our strength outlasts the work, or we will spend the night right here. <sub>underway.cue:23</sub>
- *button* Next <sub>underway.cue:24</sub>

### src/story/characters/sandbar.cue


**On the deal: first hand, first day**

- **Sandy:** Welcome to The Sandbar! I’ll be your bartender this evening. <sub>sandbar.cue:12</sub>
- **Sandy:** Today’s specials are the Paddle Split, Crankshaft with a Twist, and Best Intentions, served on the Rocks. <sub>sandbar.cue:14</sub>

**On the deal: first hand, not first day**

- **Sandy:** Welcome back, Captain, have a seat. It’s five o’clock somewhere, I’m sure. <sub>sandbar.cue:20</sub>

**On the deal: third hand**

- **Sandy:** Another round, Captain? <sub>sandbar.cue:26</sub>
- *button* Leave <sub>sandbar.cue:27</sub>
- *button* Deal <sub>sandbar.cue:28</sub>
- **Sandy:** Pub quiz, Captain! <sub>sandbar.cue:31</sub>
- **Sandy:** Name a man-made structure for retaining water. <sub>sandbar.cue:33</sub>
- *button* Well <sub>sandbar.cue:34</sub>
- *button* Dam <sub>sandbar.cue:35</sub>
- **Sandy:** Pub quiz, Captain! <sub>sandbar.cue:38</sub>
- **Sandy:** Name a common river sediment. <sub>sandbar.cue:40</sub>
- *button* Leaves <sub>sandbar.cue:41</sub>
- *button* Quartz <sub>sandbar.cue:42</sub>
- **Sandy:** Pub quiz, Captain! <sub>sandbar.cue:45</sub>
- **Sandy:** What do bankers raise along a river? <sub>sandbar.cue:47</sub>
- *button* Levy <sub>sandbar.cue:48</sub>
- *button* Levee <sub>sandbar.cue:49</sub>
- *button* I just want to leave. Please let me leave. <sub>sandbar.cue:50</sub>
- **Sandy:** You wish. <sub>sandbar.cue:54</sub>
- **Sandy:** Shore thing. <sub>sandbar.cue:58</sub>

**On the deal: last hand**

- **Sandy:** Last call! <sub>sandbar.cue:63</sub>

**When you stand pat: first hand, first day**

- **Sandy:** Going to sand pat, Captain? <sub>sandbar.cue:68</sub>

**When you stand pat: first hand, not first day**

- **Sandy:** Sand pat again? Don’t mind if you do. <sub>sandbar.cue:73</sub>

**When you stand pat: fourth hand, first day**

- **Sandy:** Sand pat again? You’ll fit right in. <sub>sandbar.cue:78</sub>

**When you stand pat: fourth hand, not first day**

- **Sandy:** You’re getting the hang of this. Do nothing. <sub>sandbar.cue:83</sub>

**After the hand: first hand, first day**

- **Gus:** That’s our own sweat won back, Captain, no more. What we lose, the river keeps. <sub>sandbar.cue:88</sub>
- **Sandy:** Your first one’s on the house. So’s your boat. <sub>sandbar.cue:91</sub>

**After the hand: still aground, quips left**

- **Sandy:** Deuce drifts into a sandbar. Orders a beer. <sub>sandbar.cue:98</sub>
- **Sandy:** Says: “Put it on my bill.” <sub>sandbar.cue:100</sub>
- **Sandy:** It wasn’t easy for me, growing up. <sub>sandbar.cue:103</sub>
- **Sandy:** You see, my mother was a beach. <sub>sandbar.cue:105</sub>
- **Sandy:** You are a very grounded person, Captain. <sub>sandbar.cue:108</sub>
- **Sandy:** You’ve got true grit, Captain. <sub>sandbar.cue:111</sub>
- **Sandy:** What’s your poison, Captain? We’ve got a fine selection of silt. <sub>sandbar.cue:114</sub>
- **Sandy:** Moonshine too, if you stick around. <sub>sandbar.cue:116</sub>
- **Sandy:** That is a very fine sediment, Captain. <sub>sandbar.cue:119</sub>
- **Sandy:** The nerve of some people! <sub>sandbar.cue:122</sub>
- **Sandy:** Calling me shallow! <sub>sandbar.cue:124</sub>
- **Sandy:** I aspire to be a Beach Club one day. <sub>sandbar.cue:127</sub>
- **Sandy:** ♪ Sand and deliver! ♪ <sub>sandbar.cue:130</sub>
- **Sandy:** ♪ Your money and your time! ♪ <sub>sandbar.cue:132</sub>
- **Sandy:** I used to be a mountain, you know. <sub>sandbar.cue:135</sub>
- **Sandy:** Erosion was a constant grind. <sub>sandbar.cue:137</sub>
- **Sandy:** Do you like the impression I made of your hull? <sub>sandbar.cue:140</sub>
- **Sandy:** Wait until you see my work on the engine! <sub>sandbar.cue:142</sub>
- **Sandy:** Do you know what the best thing about sand is? <sub>sandbar.cue:145</sub>
- **Sandy:** Sand gets everywhere. <sub>sandbar.cue:147</sub>
- **Sandy:** ♪ Do you like Piña Coladas? ♪ <sub>sandbar.cue:150</sub>
- **Sandy:** ♪ And being stuck in the sand? ♪ <sub>sandbar.cue:152</sub>

**After the hand**

- **Sandy:** I’ll slink off downstream now. See you later, Captain... if you catch my drift! <sub>sandbar.cue:157</sub>
- **Willie:** She’s off, Captain! We’re floating! <sub>sandbar.cue:160</sub>
- **Sandy:** I think you’ve had enough. You’re in no shape to navigate, better spend the night. <sub>sandbar.cue:163</sub>
- **Gus:** That’s all they’ve got, Captain. There’s not another shove in them today. <sub>sandbar.cue:166</sub>

**After the hand: last hand**

- **Willie:** That’s the light gone. She won’t move tonight. <sub>sandbar.cue:172</sub>

### src/story/characters/debris.ts


**crateTalk**

- **Willie:** Crate in the water, Captain! Let’s fish it out. <sub>deal[1] · debris.ts:110</sub>
- **Willie:** Salvaged goods, worth ${worth} at the Mercantile. <sub>verdict[1] · debris.ts:112</sub>
- **Gus:** It’s just soggy cotton, boys. <sub>verdict[2] · debris.ts:113</sub>

**SIGHTED**

- Sawyer off the bow, Captain! She’ll need watching. <sub>sawyer · debris.ts:120</sub>
- Deadhead, Captain! Just under the water, there. <sub>deadhead · debris.ts:121</sub>
- Drift pile, dead ahead! Mind the wheel, Captain. <sub>driftPile · debris.ts:122</sub>

**hazardTalk**

- **Gus:** That’s {snag}, Captain. We’ll manage. <sub>verdict[1] · debris.ts:132</sub>
- **Willie:** Clear of it, Captain! Not a scratch. <sub>verdict[1] · debris.ts:132</sub>

**debrisRecord**

- Salvaged goods, worth ${worth} at the Mercantile. <sub>debris.ts:144</sub>
- Fished out a crate. Soggy cotton. <sub>debris.ts:144</sub>
- Struck a {what}: {snag}. <sub>debris.ts:146</sub>
- Steered clear of a {what}. <sub>debris.ts:146</sub>

### src/story/log.ts


**SPELLED**

- Five <sub>5 · log.ts:10</sub>
- Ten <sub>10 · log.ts:10</sub>
- Twenty <sub>20 · log.ts:10</sub>

**outOfTheGames**

- Out of the Pilot Games. {entry} dollars gone, and the day gone with it. <sub>log.ts:11</sub>

**ENCOUNTER_RECORDS**

- Off The Sandbar at last. All hands sore. <sub>sandbar.solved · log.ts:16</sub>
- Cards on deck by lantern light. Repairs seen to. <sub>deck.solved · log.ts:20</sub>
- Cards with the strikers at the coal depot. <sub>depot.solved · log.ts:21</sub>
- An evening at the Bettendorf saloon. <sub>triCities.solved · log.ts:22</sub>

**AT_LECLAIRE**

- Made it up the rapids, docked at LeClaire. Should be smooth sailing up to Dubuque from here, although it’s still a hundred miles to go before we can even pick up the cargo. <sub>arrived · log.ts:27</sub>
- I am getting the hang of this First Mate business, and the Captain is doing very well. I think the worst is behind us, and that we will have a smooth run. <sub>musing[1] · log.ts:28</sub>
- What could possibly go wrong? <sub>musing[2] · log.ts:28</sub>

**castOffRecord**

- Cast off from {place}, {bound}. <sub>log.ts:32</sub>

**UNDER_WAY_AGAIN**

- Under way again. <sub>log.ts:33</sub>

**LEAVING_MUSCATINE**

- The first day of spring is what some folks call the day the ice lets go of the river. <sub>opening · log.ts:47</sub>

**FIRST_CRATE**

- Fished a crate of clothes-pegs out of the river. <sub>found[1] · log.ts:66</sub>
- A gross of corncob pipes. Gus grabbed a handful. <sub>found[2] · log.ts:67</sub>
- Two dozen horseshoes. I hope they bring luck. <sub>found[3] · log.ts:68</sub>
- A crate of bicycle bells. <sub>found[4] · log.ts:69</sub>
- Seed packets, dry in their tins. Labels sloughed off. <sub>found[5] · log.ts:70</sub>
- Fished out a crate of doorknobs. Now all we need is some doors. <sub>found[6] · log.ts:71</sub>
- A crate of horehound candy, a little stuck together. Taste still sweet. <sub>found[7] · log.ts:72</sub>
- Peg salvage <sub>marks[1] · log.ts:75</sub>
- Pipe salvage <sub>marks[2] · log.ts:75</sub>
- Horseshoe salvage <sub>marks[3] · log.ts:75</sub>
- Bell salvage <sub>marks[4] · log.ts:75</sub>
- Seed salvage <sub>marks[5] · log.ts:75</sub>
- Doorknob salvage <sub>marks[6] · log.ts:75</sub>
- Candy salvage <sub>marks[7] · log.ts:75</sub>
- Lost the first salvage crate. We’ll never know what’s in it. <sub>lost[1] · log.ts:77</sub>
- Had to let go of the first salvage. River wouldn’t let go. <sub>lost[2] · log.ts:78</sub>
- The river kept our first salvage. I hope it is not a sign. <sub>lost[3] · log.ts:79</sub>

**SMOOTH_RUN**

- Cargo run on Dubuque, {MUSCATINE_TO_DUBUQUE} miles up. <sub>[1] · log.ts:84</sub>
- I hope this will be a smooth run. <sub>[2] · log.ts:84</sub>
- Pick up some prime salvage <sub>[3] · log.ts:84</sub>
- Make good money on the haul <sub>[4] · log.ts:84</sub>
- And not leave it all at tables along the way <sub>[5] · log.ts:84</sub>

**firstCrateRecord**

- {line}  
> Worth ${worth} at the Mercantile. <sub>log.ts:90</sub>

**CHART_MARKS**

- Salvage <sub>salvage · log.ts:98</sub>
- Soggy cotton <sub>soggy · log.ts:99</sub>
- Lost a crate <sub>lostFirst · log.ts:100</sub>
- Aground <sub>aground · log.ts:101</sub>
- Hit a sawyer <sub>hazard.sawyer.struck · log.ts:103</sub>
- Hit a deadhead <sub>hazard.deadhead.struck · log.ts:104</sub>
- Hit a drift pile <sub>hazard.driftPile.struck · log.ts:105</sub>

**STRUCK_SANDBAR**

- Stuck on a sandbar a few miles west of Tri-Cities. <sub>log.ts:126</sub>

**AGROUND_NIGHT**

- Aground. We stay the night on the river. <sub>log.ts:128</sub>

**islandRecord**

- Kept to {way} of {island}. <sub>log.ts:131</sub>

**tradeRecord**

- Sold {name}, ${price}. <sub>log.ts:134</sub>
- Bought {name}, ${price}. <sub>log.ts:134</sub>

## The Tri-Cities

### src/story/chapters/02_triCities/index.ts


**RIVER_MARSHALL**

- I asked Mr. Klemm why we solve everything with poker games, and he told me about The River Marshall. I think it’s best to note down what he told me, in his own words, or as close to them as I can remember.  
>   
> Once, not that long ago and pretty close by, violence ruled the river as it did the plains and the cities. Men would shoot each other up over petty squabbles: the price of a horse, some gossip they’d heard. Blood soaked the streets, and those who were fearful drank whisky and bourbon until they were not, and then went out to shoot up their neighbors or get themselves shot. The river didn’t quite run red with blood, but some say it had a tint.  
>   
> Then came the man they called The River Marshall. He was no lawman, just a steamboat captain who resolved to sort out differences over cards, not bullets. Poker, he said, and Snag Poker in particular were a better measure of a man than guns or knives. Poker requires wit and cunning, to think ahead and keep your temper. No quarrel exists that can’t be solved with cards, and at the end of it, everyone is still alive.  
>   
> And so the River Code was created. Captains up and down the rivers agreed to use cards and chips, not bloodshed, to work out their differences; to settle grievances and prices alike. <sub>index.ts:26</sub>

**riverMarshall**

- Willie is intently updating the First Mate’s log. <sub>[1].lines[1].text · index.ts:31</sub>

**salvageCamp**

- Tied up below the Moline chain, to fish out what the rapids took off the boats that tried going up. <sub>[1].log[1].text · index.ts:53</sub>

**triCities**

- Anchored downstream, to save the docking fee. I waded ashore to look for work and intelligence. <sub>options[1].steps[1].log[1].text · index.ts:73</sub>
- Done <sub>options[2].steps[1].leave · index.ts:98</sub>
- Handed out the strikers’ pamphlets all afternoon. <sub>options[4].steps[1].log[1].text · index.ts:110</sub>
- Herded timber rafts off the bridge piers. <sub>options[9].menu[1] · index.ts:124</sub>
- Ferried cattle across. Cleanup took a while, but we have manure to sell now. <sub>options[9].menu[2] · index.ts:125</sub>
- Mail run, up Rock river. Gus grumbles about the price of coal. Says we’re burning money. <sub>options[9].menu[3] · index.ts:126</sub>

### src/story/chapters/02_triCities/triCities.cue


**Over the map: salvage camp**

- **Gus:** Don’t need coal for this, Captain. Just patience and a boat hook. <sub>triCities.cue:11</sub>

**Over the map: trouble aboard**

- **Gus:** {snag} wants seeing to, Captain. A night at anchor would do it. <sub>triCities.cue:16</sub>

**Over the map: nearly broke**

- **Willie:** We’re a hop and a skip from broke, Captain. I could wade ashore and ask around. <sub>triCities.cue:21</sub>

**Over the map: evening bets**

- **Willie:** At Bettendorf, they’re betting on when we’ll try the rapids. And if we’ll make it. <sub>triCities.cue:26</sub>

### src/story/chapters/02_triCities/depot.ts


**depot**

- Helped the depot crew clean up a coal spill. Bunker full. <sub>[2].choices.take.then[1].log[1].text · depot.ts:39</sub>

**sorted**

- I’ll sort out {snag}, Captain. Got nothing better to do. <sub>text · depot.ts:58</sub>

### src/story/chapters/02_triCities/depot.cue


**On the deal: at the gate, first visit**

- **Mick:** Been a while! Ain’t seen the Best Intentions since last summer. Where’s Bill? <sub>depot.cue:11</sub>
- *button* Family <sub>depot.cue:12</sub>
- **You:** Family business. <sub>depot.cue:15</sub>
- **Mick:** Left you in charge, did he? Wise man. Ain’t got no coal to sell you, though. Strike’s on, see. <sub>depot.cue:18</sub>
- *button* Leave <sub>depot.cue:19</sub>
- *button* Snag? <sub>depot.cue:20</sub>
- **Mick:** Can’t decline a friendly game to pass the time, right, fellas? Nothing much else to do around here, with this striking business. <sub>depot.cue:24</sub>
- *button* Deal <sub>depot.cue:25</sub>

**On the deal: at the gate, not first visit**

- **Mick:** Welcome back, Captain. Strike’s still on. Fancy a game to pass the time? <sub>depot.cue:30</sub>
- *button* Leave <sub>depot.cue:31</sub>
- *button* Snag? <sub>depot.cue:32</sub>

**On the Flop: not at the gate, even hand**

- **Mick:** You load sixteen tons, and what do you get? <sub>depot.cue:37</sub>
- **Tommy:** How do I look, Captain? <sub>depot.cue:41</sub>
- *button* Good <sub>depot.cue:42</sub>
- *button* Striking <sub>depot.cue:43</sub>
- **Tommy:** Coal’s getting expensive, I hear. No better upriver. <sub>depot.cue:46</sub>

**After the hand: not at the gate, paid**

- **Mick:** What do you know. Coal’s spilling over down by the tipple. Big mess. <sub>depot.cue:51</sub>
- **Tommy:** Wish someone would get that spill gone. We sure can’t. We’re on strike. Can’t do nothing about it. <sub>depot.cue:54</sub>
- *button* Leave <sub>depot.cue:55</sub>
- *button* Take <sub>depot.cue:56</sub>

**After the hand: not at the gate, not paid, last hand, first visit**

- **Mick:** Good game, Captain. Come by any time. We’re not going anywhere. <sub>depot.cue:61</sub>

**After the hand: not at the gate, not paid, last hand, not first visit**

- **Mick:** Good game, Captain. Any time. We’re not going anywhere. <sub>depot.cue:66</sub>

**After the hand: not at the gate, not paid, not last hand, folded**

- **Mick:** Folding, Cap’n? You wouldn’t be… letting us win, now would you? <sub>depot.cue:71</sub>

**After the hand: not at the gate, not paid, not last hand, not folded**

- **Tommy:** Funds for the strike chest! That should last us another day or two. <sub>depot.cue:77</sub>
- **Tommy:** That’s the week’s bread and beans. Much obliged, Captain. <sub>depot.cue:80</sub>
- **Tommy:** The union thanks you, Captain. <sub>depot.cue:83</sub>
- **Mick:** Well played, Captain. <sub>depot.cue:89</sub>
- **Mick:** Ah. You win some, you lose some. <sub>depot.cue:92</sub>
- **Mick:** Easy come, easy go. <sub>depot.cue:95</sub>

### src/story/chapters/02_triCities/bettendorf.ts


**saloon**

- The crew stayed aboard, playing Snag for buttons. Lars sang. <sub>[2].log[1].text · bettendorf.ts:33</sub>

**breakfast**

- Captain treated the crew to breakfast at the Bettendorf saloon. <sub>[1].log[1].text · bettendorf.ts:39</sub>

### src/story/chapters/02_triCities/bettendorf.cue


**On the deal: introductions**

- **Willie:** Here we are, at Bettendorf. They’re batty about betting here, Captain. <sub>bettendorf.cue:11</sub>
- **Tripp:** House rule: we play till somebody wins with three of a kind. Three cities, three of a kind. <sub>bettendorf.cue:14</sub>
- *button* Three? <sub>bettendorf.cue:15</sub>
- **You:** I counted four cities on the way in. <sub>bettendorf.cue:18</sub>
- **Odds:** Only if you count us, here in Bettendorf. <sub>bettendorf.cue:21</sub>
- **Odds:** Three to one Bettendorf makes Tri-Cities the Quad-Cities. <sub>bettendorf.cue:23</sub>

**On the deal: first hand, not first visit, not gaylord in town**

- **Tripp:** Welcome back, Captain. Same house rule: three of a kind ends the game. <sub>bettendorf.cue:28</sub>

**On the Flop: third hand**

- **Lenny:** ♪ Everybody knows that the thaw is flowing, everybody knows that the river’s strong ♪ <sub>bettendorf.cue:33</sub>

**On the Flop: not third hand, not introductions**

- **Odds:** Anyone care to bet who the next president will be? <sub>bettendorf.cue:39</sub>
- **Odds:** Pay up, Bertram. A bet’s a bet. <sub>bettendorf.cue:42</sub>
- **Odds:** Eleven to four it’ll rain tomorrow. <sub>bettendorf.cue:45</sub>
- **Odds:** Out of general interest... when will you be going up the rapids? <sub>bettendorf.cue:48</sub>
- **Odds:** Are you, by any chance, a Sagittarius? <sub>bettendorf.cue:51</sub>
- **Odds:** Help me settle a bet... were you born on a Sunday? <sub>bettendorf.cue:54</sub>

**After the hand: trips**

- **Tripp:** Three of a kind wins the game. That settles it for tonight. <sub>bettendorf.cue:59</sub>

**After the hand: last hand, not trips**

- **Tripp:** No three of a kind tonight. We’ll call it a draw, and argue about it tomorrow. <sub>bettendorf.cue:64</sub>

**On the deal: first hand, gaylord in town, gaylord free, not thanked**

- **Gaylord:** I am in your debt, Captain. It’s not a sentence I say often. <sub>bettendorf.cue:71</sub>

**On the deal: first hand, gaylord in town, gaylord free, thanked**

- **Gaylord:** My clients? Pitiful men, lacking the skill and courage even to lose convincingly at poker. Bah, good riddance. <sub>bettendorf.cue:76</sub>
- **Gaylord:** They’ll come back down past here soon enough, and then I will fleece them again, and they deserve it, the parasites. <sub>bettendorf.cue:78</sub>

**On the deal: first hand, gaylord in town, not gaylord free, bingo days, in-laws tip**

- **Gaylord:** Bingo, Captain. She said bingo. To me. <sub>bettendorf.cue:83</sub>

**On the deal: first hand, gaylord in town, not gaylord free, bingo days, not in-laws tip**

- **Gaylord:** Ah, finally! A proper game, at last. <sub>bettendorf.cue:91</sub>
- *button* Bingo <sub>bettendorf.cue:92</sub>
- *button* Contract <sub>bettendorf.cue:93</sub>
- **You:** Sure beats bingo, that’s for sure. <sub>bettendorf.cue:97</sub>
- **You:** Yet you are under contract to continue the travesty tomorrow? <sub>bettendorf.cue:102</sub>
- **Gaylord:** Ugh, don’t mention that vile game. My contract with Captain Voss stands. <sub>bettendorf.cue:107</sub>
- **Gaylord:** For now, let’s enjoy our respite. <sub>bettendorf.cue:109</sub>
- *button* Snag <sub>bettendorf.cue:110</sub>
- *button* Deal <sub>bettendorf.cue:111</sub>
- **You:** Well said. Let’s play. <sub>bettendorf.cue:115</sub>
- **You:** No way out of that contract? <sub>bettendorf.cue:119</sub>
- **Gaylord:** Can’t wiggle out of it, I’m afraid. <sub>bettendorf.cue:122</sub>
- **Gaylord:** But there might be a way, still: he’s only going up the rapids to get his In-Laws up to Dubuque, for the President’s rally. <sub>bettendorf.cue:124</sub>
- *button* Deal <sub>bettendorf.cue:125</sub>
- *button* Teddy <sub>bettendorf.cue:126</sub>
- **You:** Hm. Deal the cards, Mr. Montague. <sub>bettendorf.cue:130</sub>
- **You:** President Roosevelt? In Dubuque? <sub>bettendorf.cue:134</sub>
- **Gaylord:** That’s the one. Big supporters, his In-Laws. If someone were to take them up, he’d have no reason to hold me to the contract. <sub>bettendorf.cue:137</sub>

**On the deal: first hand, gaylord in town, not gaylord free, not bingo days, known gaylord**

- **Gaylord:** Captain. Breakfast is still served, and I am still at it. <sub>bettendorf.cue:142</sub>

**On the deal: first hand, gaylord in town, not gaylord free, not bingo days, not known gaylord**

- **Gaylord:** Gaylord Montague, Esquire, Captain. I play at Davenport of a noon, on behalf of those who’d rather not. You’ll find me at breakfast. <sub>bettendorf.cue:147</sub>

### src/story/chapters/02_triCities/breakfast.cue


**On the deal: a loan on offer**

- **Gaylord:** Fearless and audacious. I do see myself in you, Captain. <sub>breakfast.cue:10</sub>
- **Gaylord:** {loan} dollars now, twice that back in two weeks. Should a third week begin, twice that again. <sub>breakfast.cue:12</sub>
- *button* Good day <sub>breakfast.cue:13</sub>
- *button* Done <sub>breakfast.cue:14</sub>

**On the deal: not a loan on offer**

- **Gaylord:** The eggs are adequate, Captain. Good morning. <sub>breakfast.cue:19</sub>
- *button* Good day <sub>breakfast.cue:20</sub>

### src/story/chapters/02_triCities/gazette.ts


**STORIES**

- Boats Line Up at Davenport <sub>[1].head · gazette.ts:30</sub>
- Captains come from three states for the Pilot Games; a pilot up the rapids for the winner. <sub>[1].deck · gazette.ts:30</sub>
- Miners Strike Drags On <sub>[2].head · gazette.ts:31</sub>
- Coal dear at every landing. Strikers pass the hat on the levee. <sub>[2].deck · gazette.ts:31</sub>
- Timber Rafts Scratch Up Docks <sub>[3].head · gazette.ts:32</sub>
- City Council does nothing. <sub>[3].deck · gazette.ts:32</sub>
- No Mail for Rock River Residents <sub>[4].head · gazette.ts:33</sub>
- Coal too dear to make the mail run pay, says captain. <sub>[4].deck · gazette.ts:33</sub>
- Salvagers Camp Rapids <sub>[5].head · gazette.ts:34</sub>
- Crates fished out below the chains fetch good money at the Exchange. <sub>[5].deck · gazette.ts:34</sub>
- Card Sharp Enters Pilot Games <sub>[6].head · gazette.ts:36</sub>
- Gaylord Montague, Esq. represents captains lacking game in Davenport’s Pilot Games. <sub>[6].deck · gazette.ts:37</sub>
- Card Sharp Curses Pilot Games <sub>[7].head · gazette.ts:42</sub>
- "Bingo is vile, despicable", says Gaylord Montague, Esq. <sub>[7].deck · gazette.ts:43</sub>

**NUMBERS**

- No <sub>[1] · gazette.ts:48</sub>
- One <sub>[2] · gazette.ts:48</sub>
- Two <sub>[3] · gazette.ts:48</sub>
- Three <sub>[4] · gazette.ts:48</sub>
- Four <sub>[5] · gazette.ts:48</sub>
- Five <sub>[6] · gazette.ts:48</sub>

**braved**

- {tried} {boats} braved the chains. <sub>gazette.ts:61</sub>

**news**

- She didn’t make it. <sub>gazette.ts:62</sub>
- None made it. <sub>gazette.ts:62</sub>
- The good news: she made it. <sub>gazette.ts:62</sub>
- The good news: all made it. <sub>gazette.ts:62</sub>
- The good news: {made} made it. <sub>gazette.ts:62</sub>

**rapidsReport**

- Spring Flow Wreckage <sub>head · gazette.ts:63</sub>
- {braved} {news} <sub>deck · gazette.ts:63</sub>

**levee**

- Tri-City Times <sub>paper · gazette.ts:72</sub>
- Moline, Ill. · Day {day} · One Cent <sub>dateline · gazette.ts:73</sub>

### src/story/chapters/02_triCities/derryBelle.ts


**derryBelle**

- Rowed across to the Derry Belle, for cards with Captain Voss and his in-laws. <sub>[1].log[1].text · derryBelle.ts:34</sub>
- Captain Voss’s in-laws, Finlay and Morag, came aboard, bound for Dubuque and the President’s rally. <sub>[2].choices.passengers.then[1].log[1].text · derryBelle.ts:47</sub>

### src/story/chapters/02_triCities/derryBelle.cue


**On the deal: first hand, first visit**

- **Voss:** Captain! Jack Voss, of the Belle. Come aboard. <sub>derryBelle.cue:9</sub>
- **Voss:** These are my wife’s people, Finlay and Morag. Bound for Dubuque, for the President’s rally. <sub>derryBelle.cue:11</sub>

**On the deal: first hand, not first visit**

- **Voss:** Back again, Captain? Deal her in, Morag. <sub>derryBelle.cue:16</sub>

**After the hand: in-laws won**

- **Morag:** You’re good company, Captain. Better than some. <sub>derryBelle.cue:21</sub>
- *button* Good night <sub>derryBelle.cue:22</sub>
- *button* Passengers <sub>derryBelle.cue:23</sub>
- **You:** Matter of fact, I am going up to Dubuque myself. I can’t offer the outstanding amenities of this fine ship, but if you would like to travel up with me, my best room is at your disposal. <sub>derryBelle.cue:27</sub>
- **Morag:** Do you really mean that, Captain? <sub>derryBelle.cue:30</sub>
- *button* No <sub>derryBelle.cue:31</sub>
- *button* Yes <sub>derryBelle.cue:32</sub>
- **You:** Forget I said anything. I would not dream to come between you lovely folks and your son-in-law. <sub>derryBelle.cue:36</sub>

**After the hand: last hand, not in-laws won**

- **Voss:** That’s the evening, Captain. <sub>derryBelle.cue:41</sub>
- *button* Good night <sub>derryBelle.cue:42</sub>
- *button* Well played <sub>derryBelle.cue:43</sub>

**Over the map: passengers**

- **You:** I would be honored to take you up. No charge. <sub>derryBelle.cue:49</sub>

## The crew, aboard (the deck game, advice, chatter)

### src/story/characters/crew.ts


**deckLines**

- Kerosene running short. <sub>log[2] · crew.ts:23</sub>
- A fine moon tonight. After cards, Lars sang songs from his homeland. <sub>log[3] · crew.ts:24</sub>
- Frogs along the bank complain about the weather. <sub>log[5] · crew.ts:26</sub>
- Light rain. Pilot house roof has a leak. <sub>log[6] · crew.ts:27</sub>

**questions**

- *button* Deal <sub>[1].replies[2].label · crew.ts:97</sub>

### src/story/characters/crew.cue


**On the deal: pilot news**

- **Willie:** I asked around, Captain. There’s only one pilot for the rapids this early: Ellie Sawyer, out of Cordova. She takes one boat up each day. <sub>crew.cue:12</sub>
- *button* One? <sub>crew.cue:13</sub>
- **You:** One boat? With half the river lined up at Davenport? <sub>crew.cue:16</sub>
- **Willie:** They play for it, Captain. Snag, of course. Five dollars in the morning, and the winners sit down with her at noon. She’ll take whoever wins, and their winnings. <sub>crew.cue:19</sub>

**Line: quip engine sand**

- **Gus:** The engine does not care much for sand. <sub>crew.cue:27</sub>

**Line: quip cold beans**

- **Willie:** Cold beans for supper, Captain! Woulda been warm beans, if’n we had a stove. <sub>crew.cue:32</sub>

**Line: quip burnt beans**

- **Willie:** Burnt beans today, Captain. Tried cooking on the furnace. Won’t try that again. <sub>crew.cue:37</sub>

**Line: quip lars sings check**

- **Lars:** ♪ ♪ ♫ <sub>crew.cue:42</sub>

**Line: quip lars says check**

- **Lars:** Sjekk. <sub>crew.cue:47</sub>

**Line: quip good boat**

- **Gus:** She’s a good boat, the Best Intentions. <sub>crew.cue:52</sub>

**Line: quip liked us**

- **Willie:** I think he liked us, Captain. That Sandy. <sub>crew.cue:57</sub>

**Line: quip mathilda**

- **Willie:** The Mathilda tried the rapids without a pilot, Captain. Came back down by evening, all washed up, cargo lost. <sub>crew.cue:62</sub>

**Line: quip derry belle**

- **Willie:** They say the Derry Belle is queued up at Davenport. <sub>crew.cue:67</sub>

**Line: quip too early**

- **Gus:** Bit too early on the thaw to go up. Current’s too strong for our boiler. <sub>crew.cue:72</sub>

**Line: quip lars sings fold**

- **Lars:** ♫ ♪ ♫ ♪ <sub>crew.cue:77</sub>

**Line: quip lars says fold**

- **Lars:** Fåld. <sub>crew.cue:82</sub>

**Line: anything broken**

- **Gus:** Anything broken, Captain, play it on the table. <sub>crew.cue:88</sub>

**Line: cards**

- Cards, Captain? <sub>crew.cue:96</sub>

**Line: ask willie**

- **You:** Willie, any news? <sub>crew.cue:101</sub>

**Line: ask gus**

- **You:** Mr. Klemm, the engine? <sub>crew.cue:106</sub>

**Line: ask lars**

- **You:** Lars, the furnace? <sub>crew.cue:111</sub>

**Line: engine**

- **Gus:** Right as rain, Captain. Hear her? <sub>crew.cue:117</sub>
- *nervous* **Gus:** Grinding itself to death with each turn of the crankshaft. Grease and sand, Captain. <sub>crew.cue:118</sub>
- *confident* **Gus:** She purrs, Captain. New bearings, a true shaft. I could weep. <sub>crew.cue:119</sub>

**Line: lars sings furnace empty**

- **Lars:** ♪ … <sub>crew.cue:126</sub>

**Line: lars says furnace empty**

- **Lars:** Ovnen er sulten. <sub>crew.cue:131</sub>

**Line: lars sings furnace low**

- **Lars:** ♫ ♪ ? <sub>crew.cue:136</sub>

**Line: lars says furnace low**

- **Lars:** Lite kull, kaptein. <sub>crew.cue:141</sub>

**Line: lars sings furnace fine**

- **Lars:** ♪ ♫ ♪ <sub>crew.cue:146</sub>

**Line: lars says furnace fine**

- **Lars:** Det går fint. <sub>crew.cue:151</sub>

**Line: gossip coal price**

- **Willie:** Coal’s fetching eight dollars a load at the Mercantile, Captain. Funny thing, how the strikers’ heap keeps spilling over. <sub>crew.cue:161</sub>

**Line: gossip strike chest**

- **Willie:** Rourke says the strike chest is running low. Anyone who loses a dozen dollars at their table is a friend of the union, he says. <sub>crew.cue:167</sub>

**Line: gossip esquire**

- **Willie:** They say the house always used to win in Bettendorf, until that Card Sharp came along. The one they call the Esquire. <sub>crew.cue:173</sub>

**Line: gossip davenport**

- **Willie:** The captains who win at Davenport, they hardly swap a card when the table’s full. They just sit there looking stubborn, and let the others throw their money about. <sub>crew.cue:179</sub>

**Line: gossip salvage**

- **Willie:** Most boats that try the rapids lose cargo going up, and more coming back down. Some folks anchor below and fish out whatever comes floating along. <sub>crew.cue:185</sub>

**Line: gossip overhaul**

- **Willie:** The Chandlery sells a boiler overhaul for forty dollars, Captain. Mr. Klemm says it’s a good deal. <sub>crew.cue:191</sub>

**Line: gus fixes**

- **Gus:** I think I can fix {snag}, Captain. <sub>crew.cue:199</sub>

**Line: lars sings fixing**

- **Lars:** ♪ ♫ ♫ ♪ <sub>crew.cue:204</sub>

**Line: lars says fixing**

- **Lars:** Ja. Jeg fikser. <sub>crew.cue:209</sub>

**Line: willie fixes**

- **Willie:** Leave that one with me, Captain! <sub>crew.cue:214</sub>

**Line: anyone fixes**

- Leave it with me, Captain. <sub>crew.cue:219</sub>

**Line: gus passes**

- **Gus:** {snag}? Not really my trade. {fixer}? <sub>crew.cue:224</sub>

**Line: lars sings passing**

- **Lars:** ♪ ♪ ? <sub>crew.cue:229</sub>

**Line: lars says passing**

- **Lars:** Nei, nei. <sub>crew.cue:234</sub>

**Line: willie passes**

- **Willie:** {snag}? That’s one for {fixer}, Captain. <sub>crew.cue:239</sub>

**Line: flood passes**

- **Flood:** Union says that’s {fixer}’s job. <sub>crew.cue:244</sub>

**Line: anyone passes**

- Not mine, Captain. <sub>crew.cue:249</sub>

## Davenport, the rapids, LeClaire

### src/story/chapters/03_rapids/index.ts


**UNDER_STEAM**

- Captain won out, at the Pilot Games. <sub>[1] · index.ts:61</sub>
- Pilot boarded and took the helm. <sub>[2] · index.ts:62</sub>
- We are under steam, headed up. <sub>[3] · index.ts:63</sub>
- Mr. Klemm says this will be a hard day. <sub>[4] · index.ts:64</sub>
- The hardest day yet. <sub>[5] · index.ts:65</sub>
- And that I should prepare myself. <sub>[6] · index.ts:66</sub>
- But I do not know how, or for what. <sub>[7] · index.ts:67</sub>

**sweptBack**

- Bunker empty. The river took us back down to Davenport. <sub>[2].log[1].text · index.ts:91</sub>

**atDavenport**

- Entering the Davenport Pilot Games. <sub>log.text[1] · index.ts:133</sub>
- Winner gets the pilot, to go up the rapids. <sub>log.text[2] · index.ts:133</sub>
- Enter Pilot Games <sub>next · index.ts:136</sub>

**tournament**

- Hampton. Deep water close in to the shore, and the only breather on the way up. <sub>[11].log[1].text · index.ts:186</sub>

**STAGE_NAMES**

- moline chain <sub>molineChain · index.ts:204</sub>
- campbell’s chain <sub>campbellsChain · index.ts:204</sub>
- long reach <sub>longReach · index.ts:204</sub>

**leClaire**

- *caption title* The Best Intentions will return <sub>[1].title · index.ts:243</sub>

### src/story/chapters/03_rapids/noon.cue


**On the deal: first hand, first visit**

- **Ellie:** Ellie Sawyer, out of Cordova. I take one boat up the rapids today. <sub>noon.cue:9</sub>
- **Ellie:** Whoever wins this table. Or if I win it myself, the runner-up. <sub>noon.cue:11</sub>
- **Willie:** They say you’re crazy, taking boats up on the thaw. <sub>noon.cue:14</sub>
- **Ellie:** Crazy is going up without me. <sub>noon.cue:17</sub>

**On the deal: first hand, not gaylord at the table, bingo before**

- **Ellie:** Captains only, today. Just how I like it. Anyone for bingo? No? Good. Snag, then. <sub>noon.cue:23</sub>

**On the deal: first hand, gaylord at the table, bingo before**

- **Ellie:** Back for more bingo, Mr. Montague? I think this is not your game. <sub>noon.cue:29</sub>
- **Gaylord:** That does not change the nature of my contract. <sub>noon.cue:33</sub>
- **Gaylord:** Hand me that cursed card. <sub>noon.cue:35</sub>
- *button* Bingo <sub>noon.cue:36</sub>

**On the Flop: first hand, gaylord at the table, not bingo before**

- **Ellie:** A renowned player graces our table! <sub>noon.cue:43</sub>
- **Ellie:** Have you acquired a riverboat in a particularly rich pot, Mr. Montague? <sub>noon.cue:45</sub>
- **Gaylord:** Not quite. I represent the captain of the Derry Belle. <sub>noon.cue:48</sub>
- **Ellie:** I see. Not how I interpret the River Code, exactly. <sub>noon.cue:51</sub>
- **Gaylord:** The code is silent on the matter of representation, ma’am. <sub>noon.cue:54</sub>
- **Ellie:** It is also silent on the name of the game. Most captains prefer Snag, but I do carry an alternate game for just such occasions. <sub>noon.cue:57</sub>
- **Ellie:** I do hope you like Bingo. <sub>noon.cue:59</sub>
- **Gaylord:** Bingo? <sub>noon.cue:63</sub>
- *button* Bingo <sub>noon.cue:64</sub>

**Over the map: at the landing**

- **Willie:** Good luck in the Pilot Games, Captain. <sub>noon.cue:70</sub>
- **Willie:** Remember: Three tables, four players each. Five dollar stacks, winner takes all and sits down with the pilot and the other winners at noon. <sub>noon.cue:72</sub>

**Over the map: won**

- **Ellie:** That’s you, Captain. Get your hat. <sub>noon.cue:77</sub>

**Over the map: lost**

- **Ellie:** Not today, Captain. Same time tomorrow. <sub>noon.cue:82</sub>

### src/story/chapters/03_rapids/climb.cue


**On the deal: moline chain, first push**

- **Ellie:** Mr. Klemm, every pound of steam you have, if you please. <sub>climb.cue:10</sub>
- **Gus:** Every push burns a load, Captain. We’ve got six, and far to go to get more. <sub>climb.cue:13</sub>

**On the Flop: moline chain**

- **Ellie:** Jackstaff on the white house. Hold the line. <sub>climb.cue:18</sub>
- **Ellie:** See that rock? We call it Brazil Rock, now. She was a good boat, the Brazil. <sub>climb.cue:21</sub>
- **Ellie:** Mason’s Rock to port. Steady, now. <sub>climb.cue:24</sub>
- **Ellie:** Duck Creek chain. The War Eagle sat here a week, once. <sub>climb.cue:27</sub>

**After the hand: moline chain**

- **Ellie:** And that’s the Moline chain passed. That was the easy one. <sub>climb.cue:32</sub>

**On the deal: campbell’s chain, first push**

- **Ellie:** Campbell’s chain coming up. The Louisville and the Little Eagle, they both broke up on the standing wave there, off the head of that island. <sub>climb.cue:37</sub>

**On the Flop: campbell’s chain**

- **Ellie:** Take the wave on the bow. On the bow! <sub>climb.cue:42</sub>
- **Ellie:** Hold... Hold... Now! Full steam! <sub>climb.cue:45</sub>
- **Ellie:** The Danube ended her journey right here. <sub>climb.cue:48</sub>
- **Ellie:** Next mark’s the church. Steady on. <sub>climb.cue:51</sub>

**After the hand: campbell’s chain**

- **Ellie:** Campbell’s is behind us. Tell your man to breathe. <sub>climb.cue:56</sub>

**On the deal: long reach, first push**

- **Ellie:** Get a line ashore to the ring. Capstan, every hand. We’ll haul her up if we can’t steam her. <sub>climb.cue:61</sub>

**On the Flop: long reach**

- **Ellie:** St. Louis chain. The St. Louis was the dearest loss on the river. <sub>climb.cue:66</sub>
- **Ellie:** Cabin chain! Mind the Mary C.! <sub>climb.cue:69</sub>
- **Ellie:** Sycamore. Limestone. It doesn’t give. <sub>climb.cue:72</sub>
- **Ellie:** Smith’s. Nearly. Don’t you dare. <sub>climb.cue:75</sub>

**After the hand: long reach**

- **Ellie:** That’s the top. That’s LeClaire. You can breathe, Captain. We made it. <sub>climb.cue:80</sub>

**After the hand: not out of coal**

- **Gus:** That’s a load gone, Captain. {coal} left. <sub>climb.cue:86</sub>

**After the hand: out of coal**

- **Gus:** That’s the last of the coal, Captain. <sub>climb.cue:91</sub>

**Over the map: hampton**

- **Ellie:** St. Louis chain, Cabin chain, Sycamore, Smith’s. They don’t stop, Captain, so don’t you. <sub>climb.cue:97</sub>

**Over the map: swept back**

- **Ellie:** Nobody gets it every time, Captain. Same time tomorrow. <sub>climb.cue:103</sub>
- **Gus:** You’ll make it up next time, Captain. If you have more power. <sub>climb.cue:106</sub>

**Over the map: turned back**

- **Ellie:** Good. That’s the right call. You know where to find me. <sub>climb.cue:112</sub>
- **Gus:** We kept the coal, Captain. And the boat. We’ll try again. <sub>climb.cue:115</sub>

**Over the map: barely felt**

- **Gus:** She barely felt that, Captain. <sub>climb.cue:121</sub>

**Over the map: a dent**

- **Gus:** We made a dent, Captain, but no more. <sub>climb.cue:126</sub>

**Over the map: halfway**

- **Gus:** Halfway up, Captain. <sub>climb.cue:131</sub>

**Over the map: nearly there**

- **Gus:** Nearly there, Captain. Another push like that, and we have it. <sub>climb.cue:136</sub>

## The tutorial (League mode)

### src/story/chapters/00_tutorial/tutorial.ts


### src/story/chapters/00_tutorial/tutorial.cue


**On the deal: first lesson**

- **Morag:** You, there! <sub>tutorial.cue:12</sub>
- **Morag:** Have you seen my lout of a husband? <sub>tutorial.cue:14</sub>
- *button* Lout? <sub>tutorial.cue:15</sub>
- *button* Who? <sub>tutorial.cue:16</sub>
- **Morag:** Finlay by name, good‑for‑nothing by nature. <sub>tutorial.cue:20</sub>
- **Morag:** Always sneaking off to play Snag Poker. <sub>tutorial.cue:22</sub>
- *button* Snag? <sub>tutorial.cue:23</sub>
- *button* Poker? <sub>tutorial.cue:24</sub>
- **Morag:** A vile game!  
> Fit for drunkards, and liars… <sub>tutorial.cue:28</sub>
- **Morag:** … do you not know it? <sub>tutorial.cue:31</sub>
- *button* No, ma’am <sub>tutorial.cue:32</sub>
- **Morag:** Well. We can’t have that. <sub>tutorial.cue:36</sub>
- **Morag:** I’ll show you. <sub>tutorial.cue:38</sub>

**On the Flop: first lesson**

- **Morag:** Three cards each. And three cards in the middle. This is The Flop. <sub>tutorial.cue:44</sub>
- **Morag:** Since you are learning, I’ll show you my cards from the start. <sub>tutorial.cue:48</sub>
- **Morag:** See what I have? <sub>tutorial.cue:50</sub>
- *button* Aces! <sub>tutorial.cue:51</sub>
- **Morag:** Indeed. Let me see your cards… ah. <sub>tutorial.cue:55</sub>
- **Morag:** My aces beat your ladies.  
> So how can you make your hand stronger? <sub>tutorial.cue:57</sub>
- *button* Swap? <sub>tutorial.cue:59</sub>
- **Morag:** Not yet. Keep what you have, and see what comes. <sub>tutorial.cue:62</sub>

**On the Turn: first lesson**

- **Morag:** A fourth card arrives. <sub>tutorial.cue:68</sub>
- **Morag:** This is The Turn. <sub>tutorial.cue:70</sub>
- *button* Turn? <sub>tutorial.cue:71</sub>
- **Morag:** This is where the game is won and lost: the point of no return. <sub>tutorial.cue:74</sub>
- *button* …lost? <sub>tutorial.cue:75</sub>
- **Morag:** Not lost, not yet. Now you swap. <sub>tutorial.cue:80</sub>
- **Morag:** Ditch the boys, keep the queen. <sub>tutorial.cue:82</sub>
- *button* Both? <sub>tutorial.cue:83</sub>
- **Morag:** Both. <sub>tutorial.cue:86</sub>

**On the River: first lesson**

- **You:** Bah. Only number cards. <sub>tutorial.cue:91</sub>
- **Morag:** Numbers win battles, not kings and queens. <sub>tutorial.cue:94</sub>
- **Morag:** Look at the ducks. <sub>tutorial.cue:96</sub>
- *button* Ducks? <sub>tutorial.cue:97</sub>
- **Morag:** Hush. This is The River. <sub>tutorial.cue:100</sub>
- **Morag:** Pick cards to go with the ones in the middle. <sub>tutorial.cue:102</sub>
- *button* Five? <sub>tutorial.cue:103</sub>
- **Morag:** Five make a hand. Tap your queen and your deuce. <sub>tutorial.cue:106</sub>

**After the hand: first lesson**

- **Morag:** There you go: the mighty aces brought low by a flock of ducks. <sub>tutorial.cue:111</sub>
- *button* Ducks?? <sub>tutorial.cue:112</sub>
- **Morag:** Deuces, or Ducks, when they come in pairs. <sub>tutorial.cue:115</sub>
- **Morag:** Because they look a bit like ducks, swimming on the river. <sub>tutorial.cue:117</sub>
- *button* Aces, then? <sub>tutorial.cue:118</sub>
- **Morag:** A pair of aces are Bullets, and so on. <sub>tutorial.cue:121</sub>
- **Morag:** Knowing how ducks can beat bullets is the same as knowing when to fold and when to call. <sub>tutorial.cue:123</sub>
- *button* Call? <sub>tutorial.cue:124</sub>
- *button* Fold? <sub>tutorial.cue:125</sub>
- **Morag:** Better shown than told. Another hand. <sub>tutorial.cue:128</sub>
- *button* Next <sub>tutorial.cue:129</sub>

**On the Flop: second lesson**

- **Morag:** Swap a card, or keep them and see what comes? <sub>tutorial.cue:134</sub>

**On the Turn: second lesson**

- **Morag:** When there is no cost to stay in the game, that is a check. <sub>tutorial.cue:139</sub>
- **Morag:** You should always check. <sub>tutorial.cue:141</sub>
- **Morag:** Let me see your cards… <sub>tutorial.cue:145</sub>
- **Morag:** Two jacks. Against four hearts on the board, and a player who just checked. That’s a folding hand. <sub>tutorial.cue:147</sub>
- *button* Fold? <sub>tutorial.cue:148</sub>
- **Morag:** A big part of the game is knowing when to quit. <sub>tutorial.cue:151</sub>

**After the hand: second lesson**

- **Morag:** Wise. My queen of hearts made the best flush this board allows. <sub>tutorial.cue:156</sub>
- *button* Best? <sub>tutorial.cue:157</sub>
- **Morag:** Your jacks never stood a chance. <sub>tutorial.cue:161</sub>
- **Morag:** Do you know your hands, child? Which beats which? <sub>tutorial.cue:163</sub>
- *button* No, ma’am <sub>tutorial.cue:164</sub>
- *button* Of course <sub>tutorial.cue:165</sub>

**On the Flop: the hands**

- **Morag:** Hands it is, then. I’ll rig the deck and we’ll play cards open: you see my cards, I see yours. <sub>tutorial.cue:172</sub>
- *button* Yes, ma’am <sub>tutorial.cue:173</sub>
- **Morag:** We share these cards in the middle. See your ace? <sub>tutorial.cue:176</sub>
- *button* High card <sub>tutorial.cue:177</sub>
- **Morag:** That’s the high card. If you play that and I play my king, you win. <sub>tutorial.cue:180</sub>
- **Morag:** But I can play my deuce instead, and have a pair. Any pair beats any high card. So what do you do? <sub>tutorial.cue:183</sub>
- *button* Pair <sub>tutorial.cue:184</sub>
- **Morag:** Right: you play the four. Your pair of fours beats my pair of deuces. <sub>tutorial.cue:187</sub>
- *button* Ducks! <sub>tutorial.cue:188</sub>
- **Morag:** Yes: a pair of deuces is called ducks. Well done. <sub>tutorial.cue:191</sub>
- **Morag:** But I have a four too. And two pair beats one pair. So what do you do? <sub>tutorial.cue:194</sub>
- *button* Swap? <sub>tutorial.cue:195</sub>
- **Morag:** That’s right. These are all weak hands. <sub>tutorial.cue:198</sub>
- **Morag:** Let me rifle the deck for something that suits you better. Throw away the seven and the four. <sub>tutorial.cue:201</sub>

**On the Turn: the hands**

- **Morag:** And for me… a five, a six. That will do nicely. <sub>tutorial.cue:206</sub>
- **Morag:** Oh, another deuce. With my deuce, I can count three alike. <sub>tutorial.cue:209</sub>
- **Morag:** We call that three of a kind, or trips, and it beats two pair. <sub>tutorial.cue:212</sub>
- **Morag:** But I can do better. Now I can count from two to six, do you see it? Two, three, four in the middle, and five and six in my hand. <sub>tutorial.cue:215</sub>
- **Morag:** When the cards run in a row like that, it’s called a straight. <sub>tutorial.cue:218</sub>
- *button* Right. <sub>tutorial.cue:219</sub>
- **Morag:** And so can you, because an ace can also count as a one and start a run. <sub>tutorial.cue:222</sub>
- *button* Straight <sub>tutorial.cue:223</sub>
- **Morag:** Exactly. That straight is called the wheel, and since its highest card is a five, it doesn’t beat my straight. <sub>tutorial.cue:226</sub>
- **Morag:** So you must try something else. <sub>tutorial.cue:229</sub>
- *button* Flush <sub>tutorial.cue:230</sub>
- **Morag:** That’s right! Five cards of the same suit are called a flush, and a flush beats any straight. <sub>tutorial.cue:233</sub>
- *button* I win? <sub>tutorial.cue:234</sub>
- **Morag:** Not yet. See the pair on the board? <sub>tutorial.cue:237</sub>
- *button* Ducks <sub>tutorial.cue:238</sub>
- **Morag:** With a pair in the middle, someone could easily have a full house: a pair and a three of a kind together. <sub>tutorial.cue:241</sub>
- **Morag:** A full house beats every hand we have now, pretty as they are. <sub>tutorial.cue:244</sub>
- *button* I lose? <sub>tutorial.cue:245</sub>
- **Morag:** Most likely, unless you give up the hand you’ve got. A flush is a decent hand, but often not good enough with a pair in the middle. <sub>tutorial.cue:248</sub>
- **Morag:** Throw away the five and the six. I’ll find you something better still. <sub>tutorial.cue:252</sub>

**On the River: the hands**

- **Morag:** Oh! Two pair on the board now: threes, which we call crabs, and our ducks. Do you see them? <sub>tutorial.cue:257</sub>
- *button* Crabs over ducks <sub>tutorial.cue:258</sub>
- **Morag:** Very good! So everyone at the table has two pair now. Tap one of your threes. What do you have now? <sub>tutorial.cue:261</sub>
- *button* Full house! <sub>tutorial.cue:262</sub>
- **Morag:** Exactly! And so do I: ducks full of crabs. Whose hand is stronger? <sub>tutorial.cue:265</sub>
- *button* Yours <sub>tutorial.cue:266</sub>
- *button* Mine <sub>tutorial.cue:267</sub>
- **Morag:** No: mine is weaker. Your house has three threes; mine only three deuces. The bigger three wins. <sub>tutorial.cue:271</sub>
- *button* I win? <sub>tutorial.cue:272</sub>
- **Morag:** You are right: your house is stronger. <sub>tutorial.cue:276</sub>
- *button* I win? <sub>tutorial.cue:277</sub>
- **Morag:** You do, but you have an even stronger hand waiting for you. Do you see it? <sub>tutorial.cue:281</sub>
- *button* Four of a kind <sub>tutorial.cue:282</sub>
- **Morag:** Quite so. Four alike, also called quads, is the strongest hand on this board. <sub>tutorial.cue:286</sub>
- *button* Strongest? <sub>tutorial.cue:287</sub>
- **Morag:** Well, there are also straight flushes: all the numbers in a row, and in the same suit. Exceedingly rare, so it does not pay to chase them. <sub>tutorial.cue:290</sub>
- **Morag:** And those are the hands. In case you forget, they’re ranked in How it works: open the question mark and see. <sub>tutorial.cue:294</sub>
- **Morag:** Now play your four threes. <sub>tutorial.cue:297</sub>

**After the hand: the hands**

- **Morag:** Four threes beat my full house. Now you know your hands. <sub>tutorial.cue:302</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:303</sub>

**After the hand: on to the snags**

- **Morag:** And that’s how you dodge snags: you win, or you fold wisely. <sub>tutorial.cue:309</sub>
- *button* Snag? <sub>tutorial.cue:310</sub>
- **Morag:** Ah yes, snags. We’d need some stakes for that. Here, have some buttons, so we have something for the pot. <sub>tutorial.cue:313</sub>
- *button* Buttons? <sub>tutorial.cue:314</sub>
- **Morag:** You should NEVER play for money! <sub>tutorial.cue:317</sub>
- *button* Yes, ma’am <sub>tutorial.cue:318</sub>

**On the deal: snag lesson**

- **Morag:** Here: Grudging Respect, for you. Bestow it on me, if you can. <sub>tutorial.cue:324</sub>
- *button* Snag? <sub>tutorial.cue:325</sub>
- **Morag:** A snag is a burden. Win with it in your hand, and the loser takes it. Lose with it, and it costs you. <sub>tutorial.cue:328</sub>
- *button* And yours? <sub>tutorial.cue:329</sub>
- **Morag:** A Solemn Oath, never to play Snag Poker for money. You’ll be holding that soon enough. <sub>tutorial.cue:332</sub>
- *button* We’ll see <sub>tutorial.cue:333</sub>

**On the Flop: snag lesson**

- **Morag:** Now it costs a button to see the next card. You can fold, or pay to stay in the game: that’s a call. <sub>tutorial.cue:338</sub>
- *button* Call? <sub>tutorial.cue:339</sub>
- **Morag:** Yes. Call. <sub>tutorial.cue:342</sub>

**On the Turn: snag lesson**

- **Morag:** And again, to see the River. <sub>tutorial.cue:347</sub>

**After the hand: snag lesson**

- **Morag:** Hmph. Grudging Respect, landed on me. <sub>tutorial.cue:353</sub>
- **Morag:** I suppose you’ve earned it. <sub>tutorial.cue:355</sub>
- *button* Next <sub>tutorial.cue:356</sub>
- **Morag:** A full house: a fine hand, with no room for a snag. <sub>tutorial.cue:359</sub>
- **Morag:** The pot is yours. So is your Respect, still. <sub>tutorial.cue:361</sub>
- *button* Next <sub>tutorial.cue:362</sub>
- **Morag:** And now you carry my Oath. <sub>tutorial.cue:365</sub>
- **Morag:** Mind your cards. <sub>tutorial.cue:367</sub>
- *button* Next <sub>tutorial.cue:368</sub>

**After the hand: knockout**

- **Morag:** Cleaned out by a deckhand. <sub>tutorial.cue:376</sub>
- **Morag:** And I do hold a grudging respect for you, it seems. Well done. <sub>tutorial.cue:378</sub>
- *button* Deckhand? <sub>tutorial.cue:379</sub>
- *button* Again? <sub>tutorial.cue:380</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:381</sub>
- **Morag:** Cleaned out by a deckhand. <sub>tutorial.cue:384</sub>
- **Morag:** Yet your snag remains with you. <sub>tutorial.cue:386</sub>
- *button* Deckhand? <sub>tutorial.cue:387</sub>
- *button* Again? <sub>tutorial.cue:388</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:389</sub>
- **Morag:** You are out of buttons. <sub>tutorial.cue:392</sub>
- **Morag:** But I do find myself holding a grudging respect for you. <sub>tutorial.cue:394</sub>
- *button* Again? <sub>tutorial.cue:395</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:396</sub>
- **Morag:** You are out of buttons. <sub>tutorial.cue:400</sub>
- **Morag:** And your snag remains with you. <sub>tutorial.cue:402</sub>
- *button* Again? <sub>tutorial.cue:403</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:404</sub>
- **You:** First mate, actually. <sub>tutorial.cue:409</sub>
- **Morag:** I stand corrected. <sub>tutorial.cue:412</sub>
- **Morag:** Cleaned out all the same. <sub>tutorial.cue:414</sub>
- *button* Again? <sub>tutorial.cue:415</sub>
- *button* Thank you, ma’am <sub>tutorial.cue:416</sub>
- **Morag:** Now you know what Snag Poker is. <sub>tutorial.cue:421</sub>
- **Morag:** Do you swear never to play this game for money? <sub>tutorial.cue:423</sub>
- *button* I swear <sub>tutorial.cue:424</sub>
- *button* Yes. I do. <sub>tutorial.cue:425</sub>
- **Morag:** Buttons are not money. <sub>tutorial.cue:430</sub>
- **Morag:** My oath is quite safe. Deal. <sub>tutorial.cue:432</sub>
- *button* Deal <sub>tutorial.cue:433</sub>

## The dictionary (src/i18n/en.ts)

### title

- `title.name`: Steamboat Snag Poker
- `title.line1`: Steamboat
- `title.line2`: Snag Poker
- `title.tagline.0`: Because the Night Was Made for Poker
- `title.tagline.1`: Because the River Was Made for Poker
- `title.tagline.2`: A Card Game for River Captains
- `title.tagline.3`: Dump Your Snags Downstream
- `title.tagline.4`: Where Every Pot Has a Catch
- `title.tagline.5`: Mind the Snags, Captain
- `title.tagline.6`: Ante Up and Cast Off
- `title.tagline.7`: Full Steam, Full Boat
- `title.tagline.8`: In-Laws Not Included
- `title.tagline.9`: Play Your Cards, Pass On Your Problems
- `title.tagline.10`: The River Giveth, the River Taketh Away
- `title.tagline.11`: Sharp Cards, Deep Water, Stinking Hides
- `title.tutorial`: Tutorial
- `title.league`: League
- `title.story`: The Story of The Best Intentions
- `title.storyContinue`: The Story of The Best Intentions
- `title.continue`: Continue
- `title.abandon`: Start a new League?
- `title.abandonBody`: Your current game (round {month}) will be lost.
- `title.abandonYes`: New League
- `title.abandonNo`: Cancel
- `title.howTo`: How it works

### options

- `options.title`: Options
- `options.sound`: The clink of coins
- `options.on`: On
- `options.off`: Off
- `options.fullscreen`: Full screen
- `options.fullscreenTip`: The whole screen for the table, without the browser’s bars. Any tap goes back to it if the phone drops out of it.
- `options.faces`: Card faces
- `options.faceValue`: Big value
- `options.faceSuit`: Big suit
- `options.facesTip`: Big suit makes a flush easier to spot. At the table, tap a card on the board to switch.
- `options.music`: The band
- `options.volume`: Volume
- `options.musicTip`: Bennie Moten’s Kansas City Orchestra plays at The Sandbar and in the Bettendorf saloon: Tulsa Blues and Vine Street Blues in turn, their OKeh sides of 1924.

### music

- `music.nowPlaying`: Now playing: {title}, {band}, {year}

### howto

- `howto.title`: A Warning to the Decent Folk of the River
- `howto.subtitle`: concerning the Vile Game of Snag Poker
- `howto.byline`: by Morag, Governess
- `howto.intro`: Wherever two steamboat captains cross paths on the river, they sit down to a hand of Snag Poker, and their money, their boats and their good names go into the pot. So that you may know the game when you see it, and walk away, I set down its workings here. Learn first the hands by which captains ruin themselves:
- `howto.body`: Each player puts an ante into the pot: the first dollar lost, before a card is dealt. Each holds three cards; the cards in the middle belong to everyone, which is the only Christian thing about the game.  
>   
> On the Flop and the Turn you may swap any of your cards for new ones, each card dearer than the last, or keep what you have. Seeing the next card may cost a small fee: they call it a check when it is free and a call when it is not. If your hand is hopeless you may fold, on the Flop or the Turn, and give up what you put in. It is the one wise move in the game. Wiser still: fold before you sit down.  
>   
> When the River card comes, everyone makes a hand: tap the cards you mean to play, then Play hand, and the best cards in the middle fill the rest of your five. The best hand takes the whole pot, and the rest go home poorer.  
>   
> Snags are the burdens of the river: stinking cargo, tiresome passengers, thankless duties, and worse. Every snag you carry makes your ante dearer. To be rid of one you must put it in your hand and still win: then the loser takes every snag the winner dared to play. Lose with snags in your hand and you pay a forfeit for each. Four of a kind has room for a snag; a full house has not. And so misfortune passes from hand to hand, like a bad penny.  
>   
> Short of the price, a player puts in all they have and plays on. Lose that, and they are out of the game, and their boat is sold at auction. I have seen it.  
>   
> When only four captains are left afloat in a League, they sit down together at the final table, and the League stakes each of them sixty dollars more, as though they had not lost enough. There a player may raise on the River, and the others must match the raise or fold. When the first of them is broke, one more hand is dealt, the Last Hand, at double stakes, and then it is over. Gold, silver or bronze, they call it, and what a captain walks away with is their score. I call it a disgrace.
- `howto.closing`: Yours in sorrow and sobriety,
- `howto.signature`: Morag
- `howto.imprint`: Printed at her own expense, Muscatine

### street

- `street.flop`: The Flop
- `street.turn`: The Turn
- `street.river`: The River
- `street.showdown`: Showdown!
- `street.compose`: The River
- `street.standings`: Standings
- `street.part.1`: Part Two
- `street.part.2`: Part Three
- `street.part.3`: Still Riding
- `street.sub.flop`: Swap or stand pat
- `street.sub.turn`: Last chance to swap
- `street.sub.river`: Make your hand
- `street.sub.compose`: Make your hand

### table

- `table.crossing`: Round {month}
- `table.stakes`: At stake
- `table.league`: On the river
- `table.out`: out
- `table.new`: new

### draw

- `draw.check`: Check
- `draw.call`: Call
- `draw.fold`: Fold
- `draw.foldIn`: Fold · {amount} in
- `draw.allIn`: All in · {amount}
- `draw.discard`: Swap {n}
- `draw.play`: Play hand
- `draw.boardOnly`: No cards tapped, playing the board
- `draw.ridingOne`: One snag riding {cost}
- `draw.riding`: {n} snags riding {cost}

### number

- `number.2`: Two
- `number.3`: Three
- `number.4`: Four
- `number.5`: Five
- `number.6`: Six
- `number.7`: Seven
- `number.8`: Eight
- `number.9`: Nine
- `number.10`: Ten

### willie

- `willie.name`: Willie

### talk

- `talk.agree`: Agree
- `talk.decline`: Decline

### willie

- `willie.ok`: Aye!
- `willie.fished`: Blast! You fished {jokers} out of the deck. You draw again, so your hand is still full, but that snag is yours now.

### cards

- `cards.zoomTip`: Hold your finger on any card for a closer look.
- `cards.zoomClose`: Tap anywhere to put it back.

### draw

- `draw.back`: Back
- `draw.close`: Close
- `draw.oddsTitle`: Here’s what {name} could be harbouring:
- `draw.oddsTitleTable`: Here’s what any of them could be harbouring:
- `draw.theirDiscards`: Discarded by {name}
- `draw.yourDiscards`: Your discards

### list

- `list.and`:  and 

### end

- `end.next`: Next
- `end.pause`: Menu
- `end.toTitle`: Menu
- `end.gameOver`: INSOLVENT!
- `end.gameOverBody`: Your funds are gone, and you are out of the game.
- `end.gameOverKing`: {name} is the KING OF THE RIVER!
- `end.gameOverMany`: You can’t afford the ante for the next round. Better luck next time!
- `end.winGame`: KING OF THE RIVER!
- `end.lastStanding`: Every rival has gone broke. After {month} rounds, the river is yours!
- `end.again`: New game

### ladder

- `ladder.title`: The hands, best first
- `ladder.straightFlush`: Straight flush
- `ladder.fourOfAKind`: Four of a kind
- `ladder.fullHouse`: Full house
- `ladder.flush`: Flush
- `ladder.straight`: Straight
- `ladder.threeOfAKind`: Three of a kind
- `ladder.twoPair`: Two pair
- `ladder.pair`: Pair
- `ladder.highCard`: High card
- `ladder.snags`: A snag in a hand counts for nothing: it only raises the stakes.
- `ladder.eg.straightFlush`: Five in a row, one suit
- `ladder.eg.fourOfAKind`: Four kings
- `ladder.eg.fullHouse`: Three jacks and two queens
- `ladder.eg.flush`: Five of one suit
- `ladder.eg.straight`: Five in a row
- `ladder.eg.threeOfAKind`: Three eights
- `ladder.eg.twoPair`: Two jacks and two fives
- `ladder.eg.pair`: Two nines
- `ladder.eg.highCard`: Nothing but your best card
- `ladder.ties`: The same hand? Suits count for nothing: it’s dead level, and the pot rides. Whoever tied plays on, antes in, snags and all, as often as it takes. Fold, and those snags are yours.

### hand

- `hand.highCard`: High Card
- `hand.pair`: a Pair
- `hand.twoPair`: Two Pair
- `hand.threeOfAKind`: Three of a Kind
- `hand.straight`: a Straight
- `hand.flush`: a Flush
- `hand.fullHouse`: a Full House
- `hand.fourOfAKind`: Four of a Kind
- `hand.straightFlush`: a Straight Flush
- `hand.nothing`: nothing at all

### describe

- `describe.highCard`: {rank} high
- `describe.pair`: a Pair of {rank}
- `describe.trips`: Three {rank}
- `describe.quads`: Four {rank}
- `describe.twoPair`: Two Pair, {a} and {b}
- `describe.full`: a Full House, {a} full of {b}
- `describe.high`: {hand}, {rank} high

### nick

- `nick.royal`: The Royal Flush!
- `nick.fullBoat`: A Full Boat!
- `nick.waiter`: The Waiter!
- `nick.butler`: The Butler!
- `nick.deadMan`: The Dead Man's Hand!
- `nick.wheel`: The Wheel!
- `nick.broadway`: Broadway!

### call

- `call.high`: High card, {rank}
- `call.pair`: Pair of {rank}
- `call.twoPair`: Two pair, {a} and {b}
- `call.trips`: Three of a kind, {rank}
- `call.straight`: Straight, {rank} high
- `call.flush`: Flush, {suit}, {rank} high
- `call.full`: Full house, {a} and {b}
- `call.quads`: Four of a kind, {rank}
- `call.straightFlush`: Straight flush, {suit}, {rank} high
- `call.royal`: Royal flush, {suit}

### lingo

- `lingo.over`: {a} over {b}
- `lingo.full`: {a} full of {b}
- `lingo.trips`: Trip {rank}
- `lingo.quads`: Four {rank}
- `lingo.route66`: Route 66
- `lingo.deadMan`: The Dead Man’s Hand
- `lingo.waiter`: The Waiter
- `lingo.butler`: The Butler
- `lingo.wheel`: The Wheel
- `lingo.broadway`: Broadway
- `lingo.fullBoat`: A full boat
- `lingo.royal`: The Royal Flush
- `lingo.rank.2`: Ducks
- `lingo.rank.3`: Crabs
- `lingo.rank.4`: Sailboats
- `lingo.rank.5`: Nickels
- `lingo.rank.6`: Kicks
- `lingo.rank.7`: Walking Sticks
- `lingo.rank.8`: Snowmen
- `lingo.rank.10`: Dimes
- `lingo.rank.11`: Hooks
- `lingo.rank.12`: Ladies
- `lingo.rank.13`: Cowboys
- `lingo.rank.14`: Bullets

### nick

- `nick.rank.2`: Ducks!
- `nick.rank.3`: Crabs!
- `nick.rank.4`: Sailboats!
- `nick.rank.7`: Walking Sticks!
- `nick.rank.8`: Snowmen!
- `nick.rank.10`: Dimes!
- `nick.rank.11`: Hooks!
- `nick.rank.12`: Ladies!
- `nick.rank.13`: Cowboys!
- `nick.rank.14`: Bullets!

### rank

- `rank.name.2`: two
- `rank.name.3`: three
- `rank.name.4`: four
- `rank.name.5`: five
- `rank.name.6`: six
- `rank.name.7`: seven
- `rank.name.8`: eight
- `rank.name.9`: nine
- `rank.name.10`: ten
- `rank.name.11`: jack
- `rank.name.12`: queen
- `rank.name.13`: king
- `rank.name.14`: ace
- `rank.plural.2`: deuces
- `rank.plural.3`: threes
- `rank.plural.4`: fours
- `rank.plural.5`: fives
- `rank.plural.6`: sixes
- `rank.plural.7`: sevens
- `rank.plural.8`: eights
- `rank.plural.9`: nines
- `rank.plural.10`: tens
- `rank.plural.11`: jacks
- `rank.plural.12`: queens
- `rank.plural.13`: kings
- `rank.plural.14`: aces

### card

- `card.long`: the {rank} of {suit}
- `card.snag`: SNAG

### suit

- `suit.c`: Clubs
- `suit.d`: Diamonds
- `suit.h`: Hearts
- `suit.s`: Spades

### rank

- `rank.title.2`: Two
- `rank.title.3`: Three
- `rank.title.4`: Four
- `rank.title.5`: Five
- `rank.title.6`: Six
- `rank.title.7`: Seven
- `rank.title.8`: Eight
- `rank.title.9`: Nine
- `rank.title.10`: Ten
- `rank.title.11`: Jack
- `rank.title.12`: Queen
- `rank.title.13`: King
- `rank.title.14`: Ace

### show

- `show.tb.kicker.you`: Same hand! Your {win} kicker beats {name}’s {lose}.
- `show.tb.kicker.them`: Same hand! {name}’s {win} kicker beats your {lose}.
- `show.tb.next.you`: Same hand! Your {win} beats {name}’s {lose} on the next card.
- `show.tb.next.them`: Same hand! {name}’s {win} beats your {lose} on the next card.
- `show.tb.suit.you`: Dead level! Your {win} beats {name}’s {lose} on suit.
- `show.tb.suit.them`: Dead level! {name}’s {win} beats your {lose} on suit.
- `show.deadCard`: snag
- `show.tb.kicker.snag.them`: Same hand! {name}’s {win} kicker beats {snags}{end}
- `show.tb.kicker.snag.you`: Same hand! Your {win} kicker beats {snags}{end}
- `show.youWin`: You win!
- `show.youLose`: You lose!
- `show.draw`: A dead heat!
- `show.split`: Pot split
- `show.lost`: {amount} lost
- `show.folded`: Folded
- `show.next`: Next

### hr

- `hr.move.fold`: Folds
- `hr.move.swap`: Swaps {n}
- `hr.move.call`: Calls · {amount}
- `hr.move.check`: Checks
- `hr.folded`: Folded
- `hr.dealer`: Dealer
- `hr.byFolds`: The rest folded: {name} takes the pot.
- `hr.rides`: Dead level! The pot rides.
- `hr.split`: Pot split: {names}.
- `hr.wins`: {name} takes the pot!
- `hr.snagsTo`: The snags go to {name}.
- `hr.byFolds.you`: The rest folded: you take the pot.
- `hr.youFolded`: You folded: {name} takes the pot.

### table

- `table.deckSnag`: A snag in the deck
- `table.deckSnags`: Snags in the deck: {n}

### pass

- `pass.passTo`: Pass the phone to
- `pass.itsMe`: I’m {name}
- `pass.wins`: {name} takes the table!

### hr

- `hr.wins.you`: You take the pot!
- `hr.snagsTo.you`: The snags go to you.
- `hr.youAreOut`: You’re out. Watch the rest play it out.
- `hr.again`: Again

### finale

- `finale.next`: Four captains left. You have been invited to The High Rollers Table.
- `finale.go`: Accept

### hr

- `hr.raise`: Raise · {amount}
- `hr.match`: Match · {amount}
- `hr.move.raise`: Raises · {amount}
- `hr.move.match`: Matches · {amount}
- `hr.raised`: Raised · {amount}
- `hr.lastHand`: The Last Hand · stakes ×{n}
- `hr.lastHandNext`: Next: The Last Hand.
- `hr.lastHandTitle`: The Last Hand
- `hr.lastHandStakes`: Stakes ×{n}
- `hr.isOut`: {name} is broke.
- `hr.isOut.you`: You are broke.
- `hr.areOut`: {names} are broke.
- `hr.out`: Out
- `hr.place.0`: gold
- `hr.place.1`: silver
- `hr.place.2`: bronze
- `hr.walkAway`: You walk away with {amount}.
- `hr.broke`: You leave with nothing.

### show

- `show.continue`: Continue ▸
- `show.skip`: Skip

### character

- `character.captain.name`: Captain
- `character.captain.you`: You
- `character.konrad.name`: Konrad Marlowe
- `character.konrad.nick`: Whiteknuckle
- `character.konrad.boat`: Captain of the Monarch
- `character.konrad.blurb`: A hard man from a hard river. Grips the wheel, and his cards, until his knuckles go white.
- `character.maxMoritz.name`: Max Moritz
- `character.maxMoritz.nick`: Long Coat
- `character.maxMoritz.boat`: Captain of the Mischief
- `character.maxMoritz.blurb`: A very tall captain in a very long coat. The coat giggles.
- `character.ellie.name`: Ellie Sawyer
- `character.ellie.nick`: Pilot
- `character.ellie.boat`: Rapids pilot, out of Cordova
- `character.ellie.blurb`: The only pilot who takes boats up the rapids on the spring thaw. They call it crazy. She prefers adventurous.
- `character.ignatz.name`: Ignatz
- `character.ignatz.nick`: Hurler
- `character.ignatz.boat`: Captain of the Brickyard
- `character.ignatz.blurb`: A mouse with a brick, a grudge and no patience whatsoever.
- `character.nemo.name`: Nemo
- `character.nemo.nick`: Sleepwalker
- `character.nemo.boat`: Captain of the Slumber
- `character.nemo.blurb`: Never quite awake. Plays as if the cards were part of a dream.
- `character.steamboatBill.name`: Steamboat Bill
- `character.steamboatBill.called`: Bill
- `character.steamboatBill.nick`: Captain Bill
- `character.steamboatBill.boat`: Captain of the Best Intentions
- `character.steamboatBill.blurb`: A gruff old-timer who has seen every trick on the river and fallen for none of them.
- `character.finlay.name`: Finlay
- `character.finlay.nick`: Carouser
- `character.finlay.boat`: Carouser
- `character.finlay.blurb`: A bricklayer who struck it rich and never got used to it. Slips down to the river whenever his wife isn’t looking.
- `character.morag.name`: Morag
- `character.morag.nick`: Governess
- `character.morag.boat`: Governess
- `character.morag.blurb`: Came to fetch her husband home. Stayed to clean out the table.
- `character.lenny.name`: Lenny King
- `character.lenny.nick`: Troubadour
- `character.lenny.boat`: Travelling troubadour
- `character.lenny.blurb`: A wandering troubadour with a cardboard violin. Moody and gloomy; expects the worst, and is rarely disappointed.
- `character.walrus.name`: The Walrus
- `character.walrus.boat`: Captain of the Cacophony
- `character.walrus.blurb`: An old sea dog with a mighty moustache, forever at cards with his friend the Carpenter.
- `character.voss.name`: Jack Voss
- `character.voss.called`: Voss
- `character.voss.nick`: Voss
- `character.voss.boat`: Captain of the Derry Belle
- `character.voss.blurb`: A fair hand at Snag, but the Belle’s owners like a specialist for the Pilot Games. Didn’t work out, this time.
- `character.pruitt.name`: Amos Pruitt
- `character.pruitt.nick`: Old Packet
- `character.pruitt.boat`: Captain of the Prudence
- `character.pruitt.blurb`: Thirty years on the same packet line, and he sees no reason to change anything now, least of all his cards.
- `character.lund.name`: Ezra Lund
- `character.lund.nick`: Deacon
- `character.lund.boat`: Captain of the Linnea
- `character.lund.blurb`: A Moline Swede who reads scripture on the foredeck and folds when the Lord tells him to. The Lord tells him often.
- `character.crabb.name`: Josiah Crabb
- `character.crabb.nick`: Lumberman
- `character.crabb.boat`: Captain of the Mary Ellen
- `character.crabb.blurb`: Hauls lumber, and plays like it: slow, heavy, and never once in a hurry.
- `character.quist.name`: Martha Quist
- `character.quist.nick`: Widow
- `character.quist.boat`: Captain of the Augusta
- `character.quist.blurb`: Took the wheel when her husband died and has not let go of it since, nor of a dollar.
- `character.dunn.name`: Silas Dunn
- `character.dunn.nick`: Deadwood
- `character.dunn.boat`: Captain of the Hesper
- `character.dunn.blurb`: Has hit every snag between St. Paul and Cairo, and expects to hit the rest.
- `character.gaylord.name`: Gaylord Montague
- `character.gaylord.nick`: Esquire
- `character.gaylord.boat`: Travelling card-sharp
- `character.gaylord.blurb`: A professional gambler with impeccable manners and an IOU for every occasion.
- `character.harbourMaster.name`: Horace Quaid
- `character.harbourMaster.called`: The harbour master
- `character.harbourMaster.nick`: Harbour Master
- `character.harbourMaster.boat`: Harbour master at Muscatine
- `character.harbourMaster.blurb`: Has cleared every boat out of Muscatine for thirty years, and charged most of them for it.
- `character.sandbar.name`: Sandy
- `character.sandbar.nick`: The Sandbar
- `character.sandbar.boat`: Above Muscatine
- `character.sandbar.blurb`: Stands pat on everything. Takes your sweat and gives it to the river.
- `character.crate.name`: Salvage
- `character.crate.called`: Crate
- `character.crate.nick`: Crate
- `character.crate.boat`: Adrift
- `character.crate.blurb`: Could be anything. Worth a hand to find out.
- `character.sawyer.name`: Snag
- `character.sawyer.called`: Sawyer
- `character.sawyer.nick`: Sawyer
- `character.sawyer.boat`: Rooted in the riverbed
- `character.sawyer.blurb`: A whole tree, roots in the mud, nodding up and down in the current. Patient.
- `character.deadhead.name`: Snag
- `character.deadhead.called`: Deadhead
- `character.deadhead.nick`: Deadhead
- `character.deadhead.boat`: Just under the water
- `character.deadhead.blurb`: A waterlogged log, floating on end, the top of it a hand under the surface.
- `character.driftPile.name`: Snag
- `character.driftPile.called`: Drift pile
- `character.driftPile.nick`: Drift Pile
- `character.driftPile.boat`: Wherever the current left it
- `character.driftPile.blurb`: Brush, branches and a barn door, all heading for the wheel.
- `character.molineChain.name`: The Moline Chain
- `character.molineChain.called`: The Moline Chain
- `character.molineChain.boat`: The Rock Island Rapids
- `character.molineChain.blurb`: Brazil Rock, and the Duck Creek chain beyond it.
- `character.campbellsChain.name`: Campbell’s Chain
- `character.campbellsChain.called`: Campbell’s Chain
- `character.campbellsChain.boat`: The Rock Island Rapids
- `character.campbellsChain.blurb`: Three wrecks and a standing wave.
- `character.longReach.name`: The Long Reach
- `character.longReach.called`: The Long Reach
- `character.longReach.boat`: The Rock Island Rapids
- `character.longReach.blurb`: St. Louis, Cabin, Sycamore, Smith’s: the longest, hardest stretch on the river.
- `character.ellie.called`: Ellie
- `character.gaylord.called`: Gaylord
- `character.tripp.name`: Cornelius Tripp
- `character.tripp.called`: Tripp
- `character.tripp.nick`: Old Guard
- `character.tripp.boat`: Of Davenport
- `character.tripp.blurb`: Three of a kind settles it. Always has, always will.
- `character.odds.name`: Ottilie Pfeiffer
- `character.odds.called`: Odds
- `character.odds.nick`: Odds
- `character.odds.boat`: Bookmaker, of Bettendorf
- `character.odds.blurb`: Will lay you odds on anything: the cards, the weather, which way the cat jumps.
- `character.rourke.name`: Tommy Rourke
- `character.rourke.called`: Tommy
- `character.rourke.nick`: Picket
- `character.rourke.boat`: On strike, Rock Island
- `character.rourke.blurb`: Has never been so busy doing nothing.
- `character.foreman.name`: Mick Doolan
- `character.foreman.called`: Mick
- `character.foreman.nick`: Foreman
- `character.foreman.boat`: The coal yard, Rock Island
- `character.foreman.blurb`: On strike, and enjoying the card games more than he lets on.
- `character.pfund.name`: Hannelore Pfund
- `character.pfund.called`: Mrs. Pfund
- `character.pfund.nick`: Cook
- `character.pfund.boat`: Cook, by the day
- `character.pfund.blurb`: Pays no attention to anyone, and pays it loudly.
- `character.gus.name`: Augustus Klemm
- `character.gus.called`: Gus
- `character.gus.nick`: Engineer
- `character.gus.boat`: Engineer of the Best Intentions
- `character.gus.blurb`: Talks to the engine, who answers to Old Hildegard. Knows to the shovel what a stretch will burn.
- `character.lars.name`: Lars Brekke
- `character.lars.called`: Lars
- `character.lars.nick`: Fireman
- `character.lars.boat`: Fireman of the Best Intentions
- `character.lars.blurb`: Enormous, nearly silent. Eats for two, shovels for three, sings songs nobody else knows.
- `character.willie.name`: Willie
- `character.willie.called`: Willie
- `character.willie.nick`: Deck hand
- `character.willie.boat`: Deck hand and galley boy
- `character.willie.blurb`: Indomitable. The beans are his.
- `character.fireman.name`: Seamus Flood
- `character.fireman.called`: Flood
- `character.fireman.nick`: Hired fireman
- `character.fireman.boat`: Fireman, by the day
- `character.fireman.blurb`: Shovels what he’s paid to shovel.
- `character.eliza.name`: Eliza Bathory
- `character.eliza.nick`: Bone Pale
- `character.eliza.boat`: High roller on the grand steamers
- `character.eliza.blurb`: Charming, patient and terribly polite. Those who lose to her tend to stay lost.

### river

- `river.handOf`: {n} of {of}
- `river.heading`: Day {day}: {place}, {bound}
- `river.upbound`: upbound
- `river.moored`: {place}

### log

- `log.title`: The First Mate’s Log
- `log.page`: Day {day}
- `log.earlier`: The day before
- `log.later`: The day after
- `log.close`: Close the log
- `log.open`: Open the log
- `log.empty`: Nothing written yet.

### river

- `river.downbound`: downbound
- `river.inbound`: inbound
- `river.unstuck`: Something went wrong, and the game skipped ahead. (If you can, send a screenshot: {what})
- `river.aground`: aground
- `river.docked`: docked
- `river.anchored`: anchored

### hub

- `hub.anchor.name`: Anchor downstream
- `hub.anchor.desc`: Free. Willie wades ashore.
- `hub.derryBelle.name`: The Derry Belle
- `hub.derryBelle.desc`: Captain Voss and his in-laws, at cards for buttons
- `hub.bettendorf.name`: Bettendorf Saloon
- `hub.bettendorf.desc`: Cards till someone makes three of a kind
- `hub.mercantile.name`: Moline Mercantile
- `hub.mercantile.desc`: Docking fee. Chandler, market halls, dock hands
- `hub.depot.name`: Rock Island Coal Depot
- `hub.depot.desc`: Fill bunker ({n} of {max})
- `hub.pamphlets.name`: Hand Out Pamphlets
- `hub.pamphlets.desc`: Willie spends an afternoon at it, for the strikers
- `hub.tournament.name`: Davenport Pilot Games
- `hub.tournament.desc`: A pilot up the rapids, for the winner
- `hub.job:timber.name`: Job: Timber herding
- `hub.breakfast.name`: Bettendorf Breakfast
- `hub.breakfast.desc`: Gaylord Montague is staying at the saloon
- `hub.seat.name`: Davenport Pilot Games
- `hub.seat.desc`: Gaylord plays your seat today
- `hub.jobs.name`: Odd Jobs
- `hub.jobs.desc`: See what’s going
- `hub.job:timber.desc`: Pays $10 · 1 coal
- `hub.job:cattle.name`: Job: Cattle freight
- `hub.job:cattle.desc`: Pays $14 · 1 coal
- `hub.job:mail.name`: Job: Mail run
- `hub.job:mail.desc`: Pays $9 · 1 coal
- `hub.job:salvage.name`: Job: Salvage camping
- `hub.job:salvage.desc`: No coal · Crates for the crew’s power

### river

- `river.needsCoal`: Needs {n} coal
- `river.heldGround`: You hold your ground! The sand drifts away.
- `river.gainedGround`: She gains! A little further up.
- `river.won.sandbar.1`: You hold your ground! The sand drifts away.
- `river.won.sandbar.2`: She shifts! The bar gives a little.
- `river.won.sandbar.3`: The poles bite! She slides a hair.
- `river.won.sandbar.4`: A shovel’s worth of Sandy, back in the river!
- `river.won.sandbar.5`: She budges! The bar’s a little shallower.
- `river.won.sandbar.6`: That’s a few grains less of him!
- `river.won.crate.1`: Hooked it! Over the rail, dripping.
- `river.won.crate.2`: Boat hook and a heave: it’s aboard!
- `river.won.crate.3`: Landed! Heavier than it looks.
- `river.won.crate.4`: Finders keepers! Up she comes.
- `river.won.crate.5`: Out of the river and onto the deck!
- `river.won.sawyer.1`: You time the nod! Over it as it dips.
- `river.won.sawyer.2`: Past it between nods!
- `river.won.sawyer.3`: It bows, and you slip by!
- `river.won.sawyer.4`: Too slow on the nod, old tree!
- `river.won.deadhead.1`: You spot the swirl and swing wide!
- `river.won.deadhead.2`: Wide of it! It sulks off downstream.
- `river.won.deadhead.3`: It bobs up astern. Too late!
- `river.won.deadhead.4`: Missed you by a hand’s breadth!
- `river.won.driftPile.1`: You thread the brush! Not a twig in the wheel.
- `river.won.driftPile.2`: Through a gap in the jumble!
- `river.won.driftPile.3`: Poles out, fended off, and past!
- `river.won.driftPile.4`: The barn door swings by, waving!
- `river.won.rapids.1`: She gains! A little further up.
- `river.won.rapids.2`: A boat’s length gained!
- `river.won.rapids.3`: She claws up another yard!
- `river.won.rapids.4`: The wheel bites! Up she goes.
- `river.purse`: Purse
- `river.strength`: Power
- `river.control`: Control
- `river.coal`: Coal
- `river.coalLoads`: {n} of {max}
- `river.continue`: Continue
- `river.next`: Next

### ship

- `ship.title`: The Best Intentions
- `ship.bunker`: Coal bunker
- `ship.strength`: Ship’s power
- `ship.strengthNote`: What the crew make each morning, at the furnace and the engine
- `ship.control`: Control
- `ship.controlNote`: Whoever stands at the deck, and the rudder; a good supper and a good night’s sleep
- `ship.crew`: Crew
- `ship.hires`: Hired hands
- `ship.daysLeft`: {n} days left
- `ship.dayLeft`: Last day
- `ship.rehire`: Re-hire (${wage})
- `ship.noHires`: None.
- `ship.repairs`: Needs repair
- `ship.noRepairs`: Nothing. She’s sound.
- `ship.vessel`: The vessel
- `ship.bridge`: The bridge: yours, Captain.
- `ship.tomorrow`: Tap to move someone. It shows in tomorrow’s power.
- `ship.station.furnace`: Furnace
- `ship.station.engine`: Engine
- `ship.station.galley`: Galley
- `ship.station.deck`: Deck
- `ship.part.boiler`: Boiler
- `ship.part.engine`: Engine
- `ship.part.kitchen`: Kitchen
- `ship.part.rooms`: Passenger rooms
- `ship.part.rudder`: Rudder
- `ship.part.paddles`: Paddles
- `ship.part.hold`: Hold
- `ship.holdSize`: {n} crates
- `ship.rooms.0`: Storage
- `ship.rooms.1`: Cabin
- `ship.rooms.2`: Luxury
- `ship.open`: The Best Intentions

### river

- `river.proxy`: I see
- `river.pushAgain`: Push again
- `river.turnBack`: Turn back
- `river.go`: Go
- `river.back`: Back
- `river.slot.morning`: Morning
- `river.slot.afternoon`: Afternoon
- `river.slot.evening`: Evening
- `river.menu`: Menu
- `river.pause`: Pause
- `river.skip`: Skip
- `river.aye`: Aye
- `river.port`: Port
- `river.starboard`: Starboard
- `river.hold`: Hold {n} of {max}
- `river.islandAhead`: Island ahead, Captain! Port or starboard?
- `river.namedAhead`: {name} ahead, Captain! Port or starboard?
- `river.castOff`: Cast off
- `river.council`: The morning council
- `river.buy`: Buy
- `river.owned`: Aboard
- `river.needCoal`: {n} loads of coal needed to cast off.
- `river.snags`: Aboard, besides
- `river.iou`: “I’m good for it.” The house staked you ${n}, out of your winnings.
- `river.troublesTaken`: Taken on: {list}.
- `river.absorbed`: Fixed: {list}.

### credits

- `credits.next`: Chapter Two is planned for early 2027.
- `credits.title`: Credits
- `credits.madeBy`: Made by
- `credits.madeBy.who`: Ole Martin Kristiansen
- `credits.with`: With
- `credits.with.who`: Claude, by Anthropic
- `credits.music`: Music
- `credits.music.who`: Bennie Moten’s Kansas City Orchestra: Tulsa Blues and Vine Street Blues (OKeh, 1924)
- `credits.map`: Map
- `credits.map.who`: The Mississippi River Commission’s survey charts, 1890s
- `credits.type`: Typefaces
- `credits.type.who`: Limelight and Special Elite
- `credits.built`: Built with
- `credits.built.who`: Svelte
- `credits.hosted`: Hosted on
- `credits.hosted.who`: Cloudflare
- `credits.inspired`: Inspired by
- `credits.inspired.who`: Steamboat Willie (1928), Buster Keaton’s Steamboat Bill, Jr. (1928), and the song “Steamboat Bill” (1910)
- `credits.menu`: Menu

### restart

- `restart.button`: Start again
- `restart.title`: Start again from Muscatine?
- `restart.body`: This deletes your saved voyage. Chapter One plays as before; there’s nothing new to find.
- `restart.yes`: Start again
- `restart.keep`: Keep my voyage

### place

- `place.muscatine`: Muscatine
- `place.sandbar`: The Sandbar
- `place.rapids`: The Rock Island Rapids
- `place.triCities`: the Tri-Cities
- `place.leClaire`: LeClaire
- `place.davenport`: Davenport

### item

- `item.coal.name`: Buy Coal
- `item.coal.desc`: The miners’ strike has driven prices up
- `item.coal.log`: a load of coal
- `item.food.name`: Buy: Crew Supper
- `item.food.desc`: A proper supper today increases crew power and control (+4) tomorrow
- `item.food.log`: a proper supper
- `item.hammocks.name`: Hammocks
- `item.hammocks.desc`: The crew sleep better: +3 power and control every morning.
- `item.sparePole.name`: A spare pole
- `item.sparePole.desc`: Replaces a Broken Pole, or saves you from the next.
- `item.sellCoal.name`: Sell Coal
- `item.sellCoal.desc`: Surplus coal bought for premium price
- `item.sellCoal.log`: a load of coal
- `item.repair.name`: Buy: Repairs
- `item.repair.desc`: Fix mechanical and structural snags
- `item.repair.log`: repairs
- `item.fireman.name`: Hire: Fireman
- `item.fireman.desc`: A second coal-shoveler (+4) today and tomorrow
- `item.fireman.log`: a second fireman
- `item.boilerOverhaul.name`: Buy: Upgrades & Extensions
- `item.boilerOverhaul.desc`: Special offer on boiler upgrade: Get twice the work from your furnace
- `item.boilerOverhaul.log`: a boiler overhaul
- `item.engineOverhaul.name`: Buy: Engine Overhaul
- `item.engineOverhaul.desc`: New bearings, a true shaft: twice the work from your engine room
- `item.engineOverhaul.log`: an engine overhaul
- `item.helmOverhaul.name`: Buy: Helm Overhaul
- `item.helmOverhaul.desc`: New steering gear: steadier among the snags
- `item.helmOverhaul.log`: a helm overhaul
- `item.stove.name`: A proper stove
- `item.stove.desc`: Kitchen 1. Whoever’s in the galley can cook at last.

### shop

- `shop.classifieds`: Classifieds

### jobs

- `jobs.dateline`: Tri-City Times · Help Wanted · Free to Read
- `jobs.name`: Help Wanted
- `jobs.sub`: Boats for hire, by the day
- `jobs.timber.kicker`: Wanted at once
- `jobs.timber.big`: Raft Herding
- `jobs.timber.line`: Timber rafts fouling the bridge piers. A steamboat to herd them clear.
- `jobs.timber.sig`: The Bridge Office
- `jobs.cattle.kicker`: Boat wanted
- `jobs.cattle.big`: Cattle Freight
- `jobs.cattle.line`: Stock to ferry across to the Davenport yards.
- `jobs.cattle.sig`: Davenport Stock Yards
- `jobs.mail.kicker`: Contract open
- `jobs.mail.big`: Mail Run
- `jobs.mail.line`: The Rock River landings, there and back.
- `jobs.mail.sig`: U.S. Mail
- `jobs.salvage.kicker`: Free for the taking
- `jobs.salvage.big`: Salvage
- `jobs.salvage.line`: Crates come down the rapids every day. Bring a boat hook.
- `jobs.salvage.sig`: The Mercantile Exchange

### shop

- `shop.inquire`: ☞ Inquire within
- `shop.ad.exchange.kicker`: We buy and sell
- `shop.ad.exchange.big`: Salvage & Coal
- `shop.ad.exchange.line`: Premium prices, no questions
- `shop.ad.exchange.sig`: The Mercantile Exchange
- `shop.ad.diner.big`: Treat Your Crew!
- `shop.ad.diner.line`: Boost work morale with a grand supper
- `shop.ad.diner.line2`: All you can eat, one flat fee per diner
- `shop.ad.diner.sig`: Davenport Lunch Room
- `shop.ad.chandlery.big`: Repairs and Upgrades
- `shop.ad.chandlery.line`: Got a snag? We’ll fix it.
- `shop.ad.chandlery.small`: Improve your boat at
- `shop.ad.chandlery.sig`: Moline Chandlery
- `shop.ad.boiler.kicker`: Special Offer
- `shop.ad.boiler.big`: Boiler Upgrade
- `shop.ad.boiler.line`: Twice the work from the same coal
- `shop.ad.boiler.sig`: Moline Chandlery
- `shop.back`: Back
- `shop.done`: Done
- `shop.exchange.name`: The Mercantile Exchange
- `shop.exchange.dateline`: Rock Island, Ill. · On the Levee · Cash Paid
- `shop.exchange.sellSalvage`: Sell Salvage
- `shop.exchange.sellSalvageDesc`: No inquiries pertaining to provenance
- `shop.exchange.buyGoods`: Buy Goods
- `shop.exchange.buyGoodsDesc`: Fresh from the farms or the river
- `shop.exchange.empty`: Nothing in the hold.
- `shop.exchange.bunkerFull`: The bunker’s full.
- `shop.exchange.noCoal`: No coal aboard.
- `shop.exchange.full`: Hold Full
- `shop.exchange.after`: After the deal: hold {hold} of {holdMax}, bunker {coal} of {bunker}
- `shop.exchange.close`: Close
- `shop.exchange.closeDeal`: Close deal ({sign}${n})
- `shop.exchange.crate`: a crate of {good}
- `shop.exchange.crates`: {n} crates
- `shop.exchange.load`: a load of coal
- `shop.exchange.loads`: {n} loads of coal
- `shop.exchange.sold`: sold {what}
- `shop.exchange.bought`: bought {what}
- `shop.exchange.in`: ${n} in
- `shop.exchange.out`: ${n} out
- `shop.exchange.even`: even

### good

- `good.bourbon`: Bourbon
- `good.corn`: Corn
- `good.cotton`: Cotton
- `good.tobacco`: Tobacco
- `good.hides`: Hides
- `good.cloth`: Woven Cloth
- `good.sewingMachines`: Sewing Machines
- `good.pearlButtons`: Pearl Buttons

### shop

- `shop.diner.name`: Davenport Lunch Room
- `shop.diner.dateline`: Davenport, Iowa · Open Day and Night
- `shop.diner.sub`: Rivermen’s Suppers a Specialty
- `shop.diner.puff`: Steamboat crews fed at all hours, at one price, whatever they choose from the bill. Our cooks are Swedes, and our apple pie is talked of in three cities.
- `shop.diner.puffHead`: Hot, Wholesome, and Plenty of It.
- `shop.diner.noBeans`: Positively No Beans.
- `shop.diner.bill`: Bill of Fare
- `shop.diner.dish.0`: Fried River Catfish, Corn Bread
- `shop.diner.dish.1`: Potato Sausage & Lingonberries
- `shop.diner.dish.2`: Roast Pork & Kraut, Davenport Style
- `shop.diner.dish.3`: Oyster Stew, Crackers
- `shop.diner.dish.4`: Pot Roast, Mashed & Gravy
- `shop.diner.dish.5`: Meatballs & Brown Gravy
- `shop.diner.dish.6`: Lutefisk, Fridays
- `shop.diner.dish.7`: Swedish Pancakes
- `shop.diner.dish.8`: Apple Pie, à la Mode
- `shop.diner.dish.9`: Ice Cream Soda
- `shop.diner.dish.10`: Milk Shake
- `shop.diner.dish.11`: Sarsaparilla
- `shop.diner.price`: Any Supper on the Bill, the Whole Crew, Four Dollars.
- `shop.diner.fine`: Coffee with every supper. Boats hailed from the window.
- `shop.diner.effect`: Crew Supper: +{n} power and control tomorrow
- `shop.diner.order`: Order Supper ${n}
- `shop.diner.ordered`: Supper ordered for tomorrow
- `shop.diner.log`: Supper at the lunch room: {dish}. ${n}.
- `shop.chandlery.name`: Moline Chandlery
- `shop.chandlery.dateline`: Moline, Ill. · Foot of the Levee · Telephone 212
- `shop.chandlery.repairs`: Repairs
- `shop.chandlery.upgrades`: Upgrades & Extensions
- `shop.chandlery.repairsSub`: Troubles Mended While You Wait
- `shop.chandlery.repairsPuffHead`: Boilers, Shafts, Paddles, Planking.
- `shop.chandlery.repairsPuff`: Skilled mechanics on the levee day and night. Ten dollars the job, any job.
- `shop.chandlery.troubles`: Your Troubles, Captain
- `shop.chandlery.notOurs`: Not our line
- `shop.chandlery.cantAfford`: Can’t afford
- `shop.chandlery.nothing`: Nothing aboard for us to mend. Come again.
- `shop.chandlery.pickTrouble`: Pick a trouble to mend
- `shop.chandlery.mends`: Mends the {snag}: gone from your snags
- `shop.chandlery.repair`: Repair ${n}
- `shop.chandlery.log`: Had the yard mend the {snag}, ${n}.
- `shop.chandlery.catalogue`: Pick from the Catalogue
- `shop.chandlery.pickUpgrades`: Pick from the catalogue, as many as you like
- `shop.chandlery.buy`: Buy
- `shop.chandlery.buyFor`: Buy ${n}
- `shop.chandlery.stampAfford`: Can’t Afford
- `shop.chandlery.stampAboard`: Aboard
- `shop.chandlery.boilerOverhaul.name`: Boiler Overhaul
- `shop.chandlery.boilerOverhaul.puff`: Our Special Offer. Twice the work from the same coal, or your money cheerfully refunded.
- `shop.chandlery.boilerOverhaul.effect`: Twice the work from the furnace
- `shop.chandlery.engineOverhaul.name`: Engine Overhaul
- `shop.chandlery.engineOverhaul.puff`: New bearings, a true shaft. She’ll run like a watch.
- `shop.chandlery.engineOverhaul.effect`: Twice the work from the engine room
- `shop.chandlery.helmOverhaul.name`: Helm Overhaul
- `shop.chandlery.helmOverhaul.puff`: The latest steering gear, chain and quadrant. She’ll answer the wheel like a thoroughbred, through the worst snags on the river.
- `shop.chandlery.helmOverhaul.effect`: +6 power at debris, for the hand
- `shop.chandlery.bandstand.name`: A Bandstand
- `shop.chandlery.bandstand.puff`: Room for a ten-piece orchestra on your Texas deck, and dancing aboard every evening. Extensions and furnishings are built to order at our Clinton yard.
- `shop.chandlery.bandstand.effect`: Requires a Texas Deck

### item

- `item.cook.name`: Mrs. Pfund, cook
- `item.cook.desc`: Needs a kitchen. Takes the galley, for today and tomorrow.

### joker

- `joker.0`: the Barrel of Rotten Eggs
- `joker.1`: the In-Laws
- `joker.2`: the Layabout Nephew
- `joker.3`: the Unionized Coal Shoveller
- `joker.4`: the Stinking Hides
- `joker.5`: the Travelling Preacher
- `joker.6`: the Mail Run
- `joker.7`: the Runaway Mule
- `joker.8`: The Sandbar
- `joker.9`: the Fog Bank
- `joker.10`: the Crate of Live Chickens
- `joker.11`: the Unpaid Coal Bill
- `joker.generic`: a snag

### money

- `money.button`: {n} button
- `money.buttons`: {n} buttons

### joker

- `joker.12`: Grudging Respect
- `joker.13`: the Solemn Oath
- `joker.14`: the Broken Pole
- `joker.15`: the Twisted Crankshaft
- `joker.16`: the Broken Paddle
- `joker.17`: the Busted Boiler
- `joker.18`: Fatigue
- `joker.19`: the Broken Heart
- `joker.20`: the Dock Fee
- `joker.21`: Pamphlet Distribution
- `joker.22`: the Strike Support Button
- `joker.23`: On the Rocks
- `joker.24`: the Stove-in Plank
- `joker.25`: the Fouled Rudder
- `joker.26`: the Fouled Wheel
- `joker.27`: the Sprung Plank
- `joker.28`: Scraped Paint
- `joker.29`: Trust
- `joker.30`: Charm
