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

- Free spins: the reels spin again without a stake, with one extra rule per slot (expanding special symbol, wild middle reel, fixed or growing multiplier, lines paying both ways, wild wins doubled, only the six best symbols, cash tokens).
- Auto board: a short game that plays by itself (duel, multiplier ladder, drop into jars, dice trail, wheel, two-ring wheel).
- Pick board: the player taps face-down tiles. The outcome is drawn when the bonus starts and is dealt in tapping order, so the choice of tile does not change the prize or its odds.
- Gamble: a drawn prize that can be doubled at exactly 50 % up to five times, or collected. Doubling does not change the average.

| Slot | Bonus | Kind | Average prize (bets) | Buy price (bets) | Return of a bought bonus | Prize cap (bets) | Slot return with bonus |
|---|---|---|---|---|---|---|---|
| Faaraon aarre | Kirjan kierrokset | free spins | 10.472 | 12 | 87.27 % | 24,120 | 105.23 % |
| Viikinkien saalis | Ryöstöretki | auto board | 12.721 | 14 | 90.87 % | 62 | 107.50 % |
| Viidakon kuningas | Leijonan kierrokset | free spins | 11.137 | 12 | 92.81 % | 8,000 | 105.90 % |
| Tähtien takana | Raketin nousu | auto board | 12.474 | 14 | 89.10 % | 1,000 | 107.25 % |
| Hedelmäkori | Hedelmäkierrokset | free spins | 11.363 | 13 | 87.41 % | 48,000 | 106.13 % |
| Merirosvojen lahti | Aarrearkut | pick board | 14.462 | 16 | 90.38 % | 56 | 109.25 % |
| Lohikäärmeen luola | Lohikäärmeen tuli | free spins | 14.204 | 16 | 88.77 % | 60,000 | 108.99 % |
| Karkkimaa | Karkkisade | auto board | 11.621 | 13 | 89.39 % | 200 | 106.39 % |
| Noidan yö | Noidan pata | pick board | 15.969 | 18 | 88.72 % | 200 | 110.77 % |
| Savannin ilta | Savannin polku | auto board | 13.241 | 15 | 88.27 % | 39 | 108.02 % |
| Jäinen pohjola | Revontulet | free spins | 10.152 | 11 | 92.29 % | 24,000 | 104.91 % |
| Atlantis | Kolmikärjen kierrokset | free spins | 10.536 | 12 | 87.80 % | 64,000 | 105.30 % |
| Rock-ilta | Levylautanen | auto board | 14.438 | 16 | 90.23 % | 300 | 109.23 % |
| Ritarien turnajaiset | Turnajaiset | auto board | 14.060 | 16 | 87.87 % | 150 | 108.85 % |
| Neonyö | Tuplaa tai kuittaa | gamble | 12.800 | 14 | 91.43 % | 3,200 | 107.58 % |
| Onnen puutarha | Kukkaloisto | free spins | 12.607 | 14 | 90.05 % | 12,000 | 107.38 % |
| Dinojen laakso | Dinon munat | pick board | 12.917 | 14 | 92.26 % | 36 | 107.70 % |
| Samurain tie | Kirsikankukat | free spins | 11.081 | 12 | 92.35 % | 24,045 | 105.85 % |
| Suuri sirkus | Onnenpyörä | auto board | 12.500 | 14 | 89.29 % | 60 | 107.28 % |

Notes:

- Slot return with bonus = base game 94.69 % + average prize x 1.00682 %. Every slot now returns more than 100 %: over a long time the player wins. This follows from two requests together (a bonus about every 100 spins, and prizes large enough to be worth playing) and is allowed with play money. Bringing a slot under 100 % needs an average prize under about 5.27 bets, or a rarer bonus.
- Prize cap is an upper bound computed by `bonusMax()`. For the board games and the gamble it can be reached exactly. For free spins it assumes a full screen of wilds on every spin and is not always reachable together with the extra rule (for example the expanding symbol), so the game text says "at most".
- The exact rule data of each bonus (spin counts, multipliers, tile prizes, win chances) is the `BONUSES` table in `src/game/slotbonus.ts`.

## Slot sound worlds

Every slot has its own sound world in `src/ui/sound.ts` (`SOUND_WORLDS`): a root pitch, a musical scale, a waveform, a ring time and a pace. The spin, win, big win, token, bonus start, step, good, bad, big and collect sounds of a slot are built from that slot's scale only, so each slot sounds different. All sounds are synthesised in the browser with the Web Audio API. There are no audio files and nothing was downloaded or licensed. The roulette pitch rule (432, 528, 963 Hz and so on) applies to roulette only. The scales are musical choices by Doc, not measured data.

