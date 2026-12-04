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
