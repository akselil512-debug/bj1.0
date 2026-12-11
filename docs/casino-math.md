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
