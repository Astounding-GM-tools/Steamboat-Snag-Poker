# Breakfast at Bettendorf
// Treating the crew at the saloon. And look, there’s Gaylord, what a coincidence. He only brings up what he’d
// offer you. (He no longer plays your seat for you: he’s at noon for the Derry Belle, at bingo.)
// Conditions: a loan on offer (you’ve beaten him at cards, and don’t owe him).
// {loan}: the dollars he lends.

## On the deal: a loan on offer

GAYLORD
Fearless and audacious. I do see myself in you, Captain.

{loan} dollars now, twice that back in two weeks. Should a third week begin, twice that again.
+ Good day [pass] -> end
+ Done [take] -> end

## On the deal: not a loan on offer

GAYLORD
The eggs are adequate, Captain. Good morning.
+ Good day [pass] -> end
