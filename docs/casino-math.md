# Casino game maths

Every figure below is computed from the rules in `src/game/casino.ts`. The tests in `tests/casino.test.ts` recompute them on every run, so the numbers cannot drift from the code. All games use play money only.

| Game | Long-run return to player | How it is established |
|---|---|---|
| Slots (all 20 themes share one maths model) | 94.69 % | Exact enumeration of all 8^5 symbol combinations on a payline. A single line wins 4.37 % of the time; there are 9 lines. |
| Dice | 99 % before rounding, never above 99 % | Win chance is target / 100 and the multiplier is 99 / target, rounded down to two decimals. |
| Mines | 99 % before rounding, never above 99 % | Multiplier is the fair odds of the safe picks times 0.99, rounded down to two decimals. |
| Plinko, low risk | 98.98 % | Binomial distribution over 12 rows times the multiplier table. |
| Plinko, medium risk | 98.99 % | Same. |
| Plinko, high risk | 99.12 % | Same. |
| Crash | 99 % for any cash-out target | P(crash point >= x) = 0.99 / x. |

The 20 slot machines differ in name, colours and symbols only. Their reels, paylines and paytable are identical.

Payouts are rounded down to whole play-money dollars, which lowers the real return slightly at small stakes.

## Currency conversion

Changing the currency converts the play-money balance, the wallet figures (highest balance, biggest win) and the game history.

- Rates: euro foreign exchange reference rates of the European Central Bank for 10 December 2026, read on 11 December 2026 from <https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html>. The table is in `src/game/rates.ts` (29 currencies plus the euro).
- The rates are fixed in the code. The game has no server and does not fetch new rates, so they do not follow the market.
- Formula: `amount x rate(to) / rate(from)`. The balance is rounded down to a whole unit, so switching back and forth can lose at most a unit per switch and can never create money. Example: 100 000 EUR x 11.2745 = 1 127 450 SEK.
- Stakes and chips keep the same numbers in every currency (a 100 chip is 100 kr in kronor and 100 € in euros).
- The starting balance and the free refill are worth 100 000 USD; the "Miljonääri" achievement needs a balance worth 1 000 000 USD.
- The currency cannot be changed while a round is in play (blackjack hand, roulette or slot spin, mines, plinko, crash, daily wheel).
- The ECB publishes the rates for information only and discourages using them for transactions. Here they only scale play money.

## Hold & Win bonus (Kultakuume slot)

Only the Kultakuume slot has this bonus. The other 19 slots share the same base game and each has a bonus game of its own (section "Slot bonus games" below). Rules are in `src/game/holdwin.ts`; every figure below is computed exactly by `holdWinMath()` and asserted in `tests/holdwin.test.ts`.

Rules:

- On a normal spin each of the 15 positions carries a gold coin with probability 0.1345, independently of the symbols. Coins do not change the line wins.
- Six or more coins on one spin start the bonus. The coins lock and each shows a prize.
- The player gets 3 respins. On a respin every empty position lands a coin with probability 0.06. Any new coin sets the respins back to 3.
- The bonus ends when the respins run out or all 15 positions are full. A full grid doubles every prize.
- The bonus can be bought for 16 bets. A bought bonus starts with exactly six coins.

Coin prizes (multiples of the bet, weights out of 10 000 000):

| Prize | Weight | Name |
|---|---|---|
| 0.2 x | 3 000 000 | |
| 0.5 x | 3 000 000 | |
| 1 x | 2 200 000 | |
| 2 x | 1 000 000 | |
| 5 x | 550 000 | |
| 10 x | 200 000 | Mini |
| 50 x | 45 000 | Minor |
| 500 x | 4 999 | Major |
| 1 000 000 x | 1 | Grand |

Computed figures:

- Average prize of one coin: 1.67995 bets.
- Chance that a spin starts the bonus: 0.99724 %, one spin in 100.3 (binomial, 15 positions, 6 or more). The product owner asked for a bonus about every 100 spins on 2026-12-11; the first version used 0.105 and one spin in 345.8.
- Average prize of a triggered bonus: 15.218 bets. The final coin count comes from an exact recursion over (coins on the grid, respins left).
- The bonus adds 15.176 % to the return. Base game 94.69 % + bonus 15.18 % = 109.87 % in total. The slot therefore pays back more than it takes in: the prizes were kept as they were when the bonus was made more frequent. To get back under 100 % the coin prizes would have to be about a third of what they are.
- A Grand coin (1 000 000 x) lands on average once in 112 million spins.
- A bought bonus is worth 15.018 bets on average and costs 16, so it returns 93.86 %. About one bought bonus in 216 fills the grid.

A spin or a bonus is decided when it starts and paid when its animation ends. If the player leaves the slot in the middle, it is paid at once, so leaving cannot undo a result.

## Slot bonus games (the other 19 slots)

Added 2026-12-11 at the product owner's request: every slot has a different bonus game, in the styles modern online slots use. Kultakuume keeps Hold & Win (section above). The rules of the other 19 are in `src/game/slotbonus.ts`. Every average below is computed exactly by `bonusAverage()` (enumeration, not simulation) and asserted in `tests/slotbonus.test.ts`, which also checks each one against a simulation.

How a bonus starts:

- On a normal spin each of the 15 positions carries the slot's bonus token with probability 0.0308, independently of the symbols. Tokens do not change the line wins.
- Three or more tokens on one spin start the bonus: 1.00682 % of spins, one spin in 99.3 (binomial, 15 positions, 3 or more). The product owner asked for about every 100 spins.
- The bonus can also be bought. The price is the average prize times 1.07, rounded up to whole bets, so a bought bonus always returns less than 100 %.
- Prizes are multiples of the total bet. The line wins of the triggering spin are paid as well.

The four kinds:

- Free spins: the reels spin again without a stake, with a different feature per slot. Changed on 2026-12-11 (evening) at the product owner's request for sticky wilds, wild reels, expanding rounds and retriggers:
  - Faaraon aarre: 5 spins, expanding special symbol, retrigger (2 tokens on a free spin add 3 spins).
  - Viidakon kuningas: 4 spins, a full wild reel that walks from reel 5 one reel to the left per spin.
  - Hedelmäkori: 5 spins, all wins x2, retrigger (2 tokens add 3 spins).
  - Lohikäärmeen luola: 5 spins, multiplier grows x1 to x5.
  - Jäinen pohjola: 6 spins, sticky wilds (a wild stays in place until the bonus ends).
  - Atlantis: 6 spins, every wild expands to cover its reel.
  - Onnen puutarha: 3 spins with only the six best symbols, retrigger (2 tokens add 2 spins).
  - Samurain tie: 5 spins, cash blossoms (each pays 0.5 bets) and lines pay both ways.
  - How these are exact: positions are independent, so a sticky wild is present on spin i with chance 1 - (1 - 2/90)^i and an expanded reel is wild with chance 1 - (1 - 2/90)^3; the line return is enumerated with those chances. A retrigger happens on a free spin with chance 7.639 % (2 or more of 15 tokens at 0.0308); the expected number of spins is computed by `expectedSpins()` with a cap of 40 spins (5 spins with +3 become 6.487 on average). Retriggers are only used where every spin is worth the same.
- Auto board: a short game that plays by itself (duel, multiplier ladder, drop into jars, dice trail, wheel, two-ring wheel).
- Pick board: the player taps face-down tiles. The outcome is drawn when the bonus starts and is dealt in tapping order, so the choice of tile does not change the prize or its odds.
- Gamble: a drawn prize that can be doubled at exactly 50 % up to five times, or collected. Doubling does not change the average.

| Slot | Bonus | Kind | Average prize (bets) | Buy price (bets) | Return of a bought bonus | Prize cap (bets) | Slot return with bonus |
|---|---|---|---|---|---|---|---|
| Faaraon aarre | Kirjan kierrokset | free spins | 11.321 | 13 | 87.09 % | 160,800 | 106.09 % |
| Viikinkien saalis | Ryöstöretki | auto board | 12.721 | 14 | 90.87 % | 62 | 106.99 % |
| Viidakon kuningas | Leijonan kierrokset | free spins | 15.196 | 17 | 89.39 % | 16,000 | 109.99 % |
| Tähtien takana | Raketin nousu | auto board | 12.474 | 14 | 89.10 % | 1,000 | 108.71 % |
| Hedelmäkori | Hedelmäkierrokset | free spins | 12.284 | 14 | 87.75 % | 320,000 | 107.06 % |
| Merirosvojen lahti | Aarrearkut | pick board | 14.462 | 16 | 90.38 % | 56 | 108.71 % |
| Lohikäärmeen luola | Lohikäärmeen tuli | free spins | 14.204 | 16 | 88.77 % | 60,000 | 108.99 % |
| Karkkimaa | Karkkisade | auto board | 11.621 | 13 | 89.39 % | 200 | 107.85 % |
| Noidan yö | Noidan pata | pick board | 15.969 | 18 | 88.72 % | 200 | 110.23 % |
| Savannin ilta | Savannin polku | auto board | 13.241 | 15 | 88.27 % | 39 | 107.51 % |
| Jäinen pohjola | Jäätyvät villit | free spins | 14.628 | 16 | 91.42 % | 24,000 | 109.42 % |
| Atlantis | Kolmikärjen kierrokset | free spins | 11.394 | 13 | 87.64 % | 24,000 | 106.16 % |
| Rock-ilta | Levylautanen | auto board | 14.438 | 16 | 90.23 % | 300 | 108.69 % |
| Ritarien turnajaiset | Turnajaiset | auto board | 14.060 | 16 | 87.87 % | 150 | 108.34 % |
| Neonyö | Tuplaa tai kuittaa | gamble | 12.800 | 14 | 91.43 % | 3,200 | 107.50 % |
| Onnen puutarha | Kukkaloisto | free spins | 14.880 | 16 | 93.00 % | 160,000 | 109.67 % |
| Dinojen laakso | Dinon munat | pick board | 12.917 | 14 | 92.26 % | 36 | 109.16 % |
| Samurain tie | Kirsikankukat | free spins | 12.960 | 14 | 92.57 % | 20,038 | 107.74 % |
| Suuri sirkus | Onnenpyörä | auto board | 12.500 | 14 | 89.29 % | 60 | 107.20 % |

Notes:

- Slot return with bonus = base game return + average prize x 1.00682 %. The base game returns 94.69 % on the nine line slots and 94.15–96.15 % on the other game types (section "Slot game types" below). Every slot now returns more than 100 %: over a long time the player wins. This follows from two requests together (a bonus about every 100 spins, and prizes large enough to be worth playing) and is allowed with play money. Bringing a slot under 100 % needs an average prize under about 5.27 bets, or a rarer bonus.
- Prize cap is an upper bound computed by `bonusMax()`. For the board games and the gamble it can be reached exactly. For free spins it assumes a full screen of wilds on every spin and is not always reachable together with the extra rule (for example the expanding symbol), so the game text says "at most".
- The exact rule data of each bonus (spin counts, multipliers, tile prizes, win chances) is the `BONUSES` table in `src/game/slotbonus.ts`.

## Slot sound worlds

Every slot has its own sound world in `src/ui/sound.ts` (`SOUND_WORLDS`): a root pitch, a musical scale, a waveform, a ring time and a pace. The spin, win, big win, token, bonus start, step, good, bad, big and collect sounds of a slot are built from that slot's scale only, so each slot sounds different. All sounds are synthesised in the browser with the Web Audio API. There are no audio files and nothing was downloaded or licensed. The roulette pitch rule (432, 528, 963 Hz and so on) applies to roulette only. The scales are musical choices by Doc, not measured data.

## Slot game types

Added 2026-12-11 (late evening): the product owner said the slots were still copies of each other and asked for different games "like Reactoonz". That is a real game by another company, so neither its name nor its characters are used; the mechanics below are common to many slots. Eleven slots got a new base game; the nine slots with free-spin bonuses and Kultakuume keep the 5x3 line game, because their bonuses are played on it. Rules: `src/game/engines.ts`. All pays are in hundredths of the total bet.

| Game type | Slots | Grid | How it wins | Base return | How the return is known |
|---|---|---|---|---|---|
| Lines | Kultakuume and the eight free-spin slots | 5x3 | 9 paylines from the left | 94.69 % | exact (`slotRtp()`) |
| Cluster | Tähtien takana, Karkkimaa, Dinojen laakso | 7x7 | 5 or more touching symbols of one kind; they vanish and new ones fall in; a charge burst once per spin after 20 cleared symbols removes one kind | 96.15 % | simulation, 200 million spins, standard error 0.011 % |
| Pay anywhere | Noidan yö, Merirosvojen lahti, Rock-ilta | 6x5 | 9 or more of a symbol anywhere; they vanish and new ones fall in; multiplier x1, x2, x3... per tumble | 94.15 % | simulation, 400 million spins, standard error 0.019 % |
| Ways | Viikinkien saalis, Ritarien turnajaiset, Savannin ilta | 5x3 | same symbol on 3, 4 or 5 neighbouring reels from the left, every way paid (243 ways); wild on reels 2-5 | 94.18 % | exact (`waysRtp()`) |
| Classic | Neonyö, Suuri sirkus | 3x3 | 3 in a line on 5 lines, wild substitutes; a multiplier reel x1 (60 %), x2 (25 %), x3 (10 %), x5 (5 %) | 94.62 % | exact (`classicRtp()`) |

Exact formulas:

- Ways: positions are independent. For symbol s with reel-1 share a (no wild on reel 1) and later-reel share b (symbol or wild): average count on reel 1 is 3a, on later reels m = 3b, and a later reel has neither with chance z = (1 - b)^3. Expected pay = 3a x (m^2 z x pay3 + m^3 z x pay4 + m^4 x pay5), summed over the seven symbols: 94.1833 %.
- Classic: a line pays symbol s with chance (share of s + share of wild)^3 - (share of wild)^3, and three wilds with (share of wild)^3. Five lines, times the average multiplier 1.65: 94.6177 %.

Simulation of the two tumbling games:

- The tumbles make an exact formula impractical, so the return is measured. `tools/slot-sim.c` replays the rules of `engines.ts` draw for draw with the same random generator (mulberry32).
- Check that it is the same game: with seed 12345 and 200 000 spins both give exactly the same totals (cluster 19 302 515 and scatter 19 179 925 hundredths of the bet). `tests/engines.test.ts` asserts these totals, so a change to a table or to the order of draws fails the test until the simulation is run again.
- Results with seed 2026. Cluster, 200 000 000 spins: return 96.1513 %, standard error 0.0111 %, 66.0 % of spins win something, 2.48 pictures per spin, a burst on 13.8 % of spins, largest win seen 51.7 bets. Scatter, 400 000 000 spins: return 94.1504 %, standard error 0.0185 %, 30.3 % of spins win, largest win seen 517.8 bets.
- The cluster game returns about 1.5 points more than the others. It was left there rather than spending another long simulation on tuning; it can be lowered by trimming the smallest cluster pays.

Other notes:

- Bonus tokens work as before on every game type: 15 independent draws at 0.0308 per spin, three or more start the slot's bonus game. On the new grids the tokens are shown on random positions.
- In the cluster game two thirds of spins win something, and many of those wins are smaller than the bet. Such a spin is a net loss, so the game shows the amount plainly but plays no win fanfare for it. The win sound starts at one bet, and the big-win banner (with the amount counting up) at ten bets.
- Near misses are not manufactured anywhere: every position is drawn independently from the weights in the code.

