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

Only the Kultakuume slot has this bonus. The other 19 slots still share the base maths above. Rules are in `src/game/holdwin.ts`; every figure below is computed exactly by `holdWinMath()` and asserted in `tests/holdwin.test.ts`.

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
