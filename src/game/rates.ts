// Currency conversion for the play-money balance. Pure logic.
//
// Rates: euro foreign exchange reference rates of the European Central Bank for 10 December 2026,
// read on 11 December 2026 from
// https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
// Each number is how many units of the currency one euro buys.
// The rates are fixed in the code: the game has no server and does not fetch new rates.

export const RATES_DATE = '2026-12-10';

export const EUR_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.0855,
  JPY: 174.98,
  CZK: 24.474,
  DKK: 7.474,
  GBP: 0.83418,
  HUF: 367.63,
  PLN: 4.4595,
  RON: 5.3495,
  SEK: 11.2745,
  CHF: 0.9324,
  ISK: 136.8,
  NOK: 10.648,
  TRY: 55.4666,
  AUD: 1.6486,
  BRL: 6.2003,
  CAD: 1.553,
  CNY: 7.2427,
  HKD: 8.5007,
  IDR: 19954.1,
  ILS: 3.5635,
  INR: 100.7088,
  KRW: 1435.29,
  MXN: 21.5146,
  MYR: 4.5016,
  NZD: 2.0067,
  PHP: 69.532,
  SGD: 1.4035,
  THB: 36.766,
  ZAR: 18.9099,
};

/** The currency the game was designed in: starting balance and money achievements are worth this much. */
export const BASE_CURRENCY = 'USD';

export const hasRate = (code: string): boolean => Object.prototype.hasOwnProperty.call(EUR_RATES, code);

/** Currencies the player can pick: the common ones first, then the rest in alphabetical order. */
export function rateCodes(): string[] {
  const common = ['USD', 'EUR', 'SEK', 'NOK', 'DKK', 'GBP'];
  return [...common, ...Object.keys(EUR_RATES).filter((c) => !common.includes(c)).sort()];
}

/** Value of `amount` of one currency in another, not rounded. A currency without a rate is left as it is. */
export function convert(amount: number, from: string, to: string): number {
  if (from === to || !hasRate(from) || !hasRate(to)) return amount;
  return (amount * EUR_RATES[to]) / EUR_RATES[from];
}
