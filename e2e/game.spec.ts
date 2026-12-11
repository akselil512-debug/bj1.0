import { expect, Page, test } from '@playwright/test';

// Synthetic test value, not a real password.
const PASSWORD = 'testi-salasana';

async function signOut(page: Page) {
  await page.evaluate(() => localStorage.setItem('saloon21.session', ''));
  await page.reload();
}

async function signIn(page: Page, password = PASSWORD) {
  await page.getByLabel('Käyttäjätunnus').fill('Testaaja');
  await page.getByLabel('Salasana').fill(password);
  await page.getByRole('button', { name: 'Kirjaudu sisään' }).click();
}

async function enter(page: Page, name = 'Testaaja') {
  await page.goto('/');
  await page.getByLabel('Käyttäjätunnus').fill(name);
  await page.getByLabel('Salasana').fill(PASSWORD);
  await page.getByRole('button', { name: 'Luo tili' }).click();
  await page.getByRole('button', { name: 'Istu pöytään' }).click();
  await expect(page.getByRole('button', { name: 'Jaa kortit' })).toBeVisible();
}

/** Plays the hinted move until the round ends. Closes any bonus pop-up on the way. */
async function playRound(page: Page) {
  await page.getByRole('button', { name: 'Jaa kortit' }).click();
  const result = page.locator('.result-line');
  for (let i = 0; i < 60 && !(await result.isVisible()); i++) {
    const dialog = page.getByRole('dialog');
    if (await dialog.count()) await dialog.locator('button.primary').click();
    else if (await page.getByRole('button', { name: 'Ei vakuutusta' }).isVisible()) await page.getByRole('button', { name: 'Ei vakuutusta' }).click();
    else if (await page.locator('.action.best').count()) await page.locator('.action.best').click();
    await page.waitForTimeout(30);
  }
  await expect(result).toBeVisible();
}

async function axeViolations(page: Page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const axe = (window as any).axe;
    const results = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return results.violations.map((v: any) => `${v.id}: ${v.nodes.map((n: any) => n.target.join(' ')).join(' | ')}`);
  });
}

test('a new player is guided through a full round', async ({ page }) => {
  await enter(page);
  await expect(page.getByText('1/3 Panos.')).toBeVisible();
  await playRound(page);
  await expect(page.getByText('3/3 Voitonmaksu.')).toBeVisible();
  await expect(page.locator('.feedback, .result-line').first()).toBeVisible();
});

test('the guide can be skipped and hints can be switched off', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Ohita opastus' }).click();
  await expect(page.getByText('1/3 Panos.')).toBeHidden();
  await page.getByRole('button', { name: 'Profiili', exact: true }).click();
  await page.getByRole('button', { name: 'Asetukset', exact: true }).click();
  await page.getByLabel('Näytä paras siirto joka kädessä').uncheck();
  await page.getByRole('button', { name: 'Blackjack', exact: true }).click();
  await page.getByRole('button', { name: 'Jaa kortit' }).click();
  await expect(page.locator('.action.best')).toHaveCount(0);
});

test('several hands can be played side by side', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Enemmän käsiä' }).click();
  await page.getByRole('button', { name: 'Enemmän käsiä' }).click();
  await expect(page.locator('.stake-total')).toContainText('1 500');
  await playRound(page);
  expect(await page.locator('.hand').count()).toBeGreaterThanOrEqual(3);
});

test('roulette pays a winning bet and takes a losing one', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Ruletti', exact: true }).click();
  // Red and black together: exactly one wins unless the ball lands on zero.
  await page.getByRole('button', { name: 'Punainen', exact: true }).click();
  await page.getByRole('button', { name: 'Musta', exact: true }).click();
  await expect(page.locator('.roulette .bet-value')).toHaveText('1 000 $');
  await page.getByRole('button', { name: 'Pyöräytä', exact: true }).click();
  await expect(page.locator('.r-number')).toBeVisible({ timeout: 8000 });
  // Amounts use a non-breaking space as the thousands separator.
  const text = (await page.locator('.r-info .result-line').innerText()).replace(/\s/g, ' ');
  expect(['Omillesi', 'Hävisit 1 000 $']).toContain(text);
  const balance = (await page.locator('.balance-value').innerText()).replace(/\s/g, ' ');
  expect(balance).toBe(text === 'Omillesi' ? '100 000 $' : '99 000 $');
});

test('the daily wheel gives one free spin a day', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Pyörä', exact: true }).click();
  await page.getByRole('button', { name: 'Pyöräytä', exact: true }).click();
  await expect(page.locator('.d-win')).toBeVisible({ timeout: 9000 });
  await expect(page.getByRole('button', { name: 'Seuraava pyöräytys huomenna' })).toBeDisabled();
  await expect(page.locator('.balance-value')).not.toHaveText('100 000 $');
  await page.reload();
  await expect(page.getByText('Pyöräytetty tänään')).toBeVisible();
});

test('side bet odds are visible before betting', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Sivupanosten kertoimet' }).click();
  await expect(page.getByText('Täydellinen pari (sama maa)')).toBeVisible();
  await expect(page.getByText('Kolmoset samaa maata')).toBeVisible();
});

test('progress survives a reload and moves with a transfer code', async ({ page }) => {
  await enter(page);
  await playRound(page);
  await page.getByRole('button', { name: 'Profiili', exact: true }).click();
  await page.getByRole('button', { name: 'Asetukset', exact: true }).click();
  await page.getByRole('button', { name: 'Luo siirtokoodi' }).click();
  const code = await page.getByLabel('Siirtokoodi').inputValue();

  // "Remember me" keeps the player signed in over a reload.
  await page.reload();
  await expect(page.locator('.brand-sub')).toContainText('Testaaja');
  await signOut(page);
  await signIn(page, 'vaara-salasana');
  await expect(page.getByRole('alert')).toContainText('Väärä käyttäjätunnus tai salasana');
  await signIn(page);
  await page.getByRole('button', { name: 'Profiili', exact: true }).click();
  await expect(page.locator('.stats')).toContainText('Pelatut kädet');

  // A second device: empty storage, restore from the code.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Tuo siirtokoodilla' }).click();
  await page.getByLabel('Siirtokoodi').fill(code.slice(0, -2));
  await page.getByRole('button', { name: 'Tuo profiili' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Siirtokoodi').fill(code);
  await page.getByRole('button', { name: 'Tuo profiili' }).click();
  await expect(page.locator('.brand-sub')).toContainText('Testaaja');
});

test('fits a phone screen and meets WCAG 2.1 AA checks on every screen', async ({ page }) => {
  await page.goto('/');
  expect(await axeViolations(page)).toEqual([]);
  await enter(page);
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole('button', { name: 'Jaa kortit' }).click();
  await page.waitForTimeout(600);
  expect(await axeViolations(page)).toEqual([]);
  for (const tab of ['Aula', 'Ruletti', 'Pyörä', 'Profiili', 'Säännöt', 'Asetukset']) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    expect(await axeViolations(page), tab).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), tab).toBe(true);
  }
  const small = await page.evaluate(() =>
    Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => b.textContent),
  );
  expect(small).toEqual([]);
});

test('the casino home lists games and every quick game settles into the wallet', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Aula', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'WELCOME TO SALOON 21' })).toBeVisible();
  expect(await page.locator('.g-tile').count()).toBeGreaterThanOrEqual(27);

  // Search and favourites
  await page.getByLabel('Hae peliä').fill('plinko');
  await expect(page.locator('.g-tile')).toHaveCount(1);
  await page.getByRole('button', { name: 'Lisää suosikkeihin: Plinko' }).click();
  await page.getByLabel('Hae peliä').fill('');
  await expect(page.getByRole('heading', { name: 'Suosikkisi' })).toBeVisible();

  // Slots: at least 20 machines, and a spin settles
  await page.getByRole('button', { name: 'Slotit', exact: true }).click();
  expect(await page.locator('.g-tile').count()).toBeGreaterThanOrEqual(20);
  await page.locator('.g-open').first().click();
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole('button', { name: 'Pyöräytä kelat' }).click();
  await expect(page.locator('.result-line')).toHaveText(/Voitit|Ei voittoa/, { timeout: 5000 });

  const openGame = async (name: string) => {
    await page.getByRole('button', { name: 'Aula', exact: true }).click();
    await page.getByLabel('Hae peliä').fill(name);
    await page.locator('.g-open').first().click();
    expect(await axeViolations(page), name).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), name).toBe(true);
  };

  await openGame('Noppa');
  await page.getByRole('button', { name: 'Heitä noppaa' }).click();
  await expect(page.locator('.result-line')).toHaveText(/Heitto/);

  await openGame('Miinat');
  await page.getByRole('button', { name: 'Aloita kierros' }).click();
  await expect(page.getByRole('button', { name: /^Nosta/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Ruutu 1, suljettu' }).click();
  if (await page.getByRole('button', { name: /^Nosta/ }).isVisible()) await page.getByRole('button', { name: /^Nosta/ }).click();
  await expect(page.locator('.result-line')).toHaveText(/Nostit|Osuit miinaan/);

  await openGame('Plinko');
  await page.getByRole('button', { name: 'Pudota kuula' }).click();
  await expect(page.locator('.result-line')).toHaveText(/Kerroin/, { timeout: 5000 });

  await openGame('Crash');
  await page.getByRole('button', { name: '1,50×' }).click();
  await page.getByRole('button', { name: 'Aloita nousu' }).click();
  await expect(page.locator('.result-line')).toHaveText(/Nostit kertoimella 1,50×|Romahti/, { timeout: 8000 });

  // Wallet shows the five games and the VIP tier
  await page.getByRole('button', { name: 'Profiili', exact: true }).click();
  await page.getByRole('button', { name: 'Lompakko', exact: true }).click();
  expect(await axeViolations(page)).toEqual([]);
  await expect(page.locator('.history tbody tr')).toHaveCount(5);
  await expect(page.getByRole('heading', { name: /VIP-taso/ })).toBeVisible();
  const small = await page.evaluate(() =>
    Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent && (b.offsetHeight < 44 || b.offsetWidth < 44)).map((b) => b.textContent),
  );
  expect(small).toEqual([]);
});

test('language and currency can be changed', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Aula', exact: true }).click();
  await page.getByLabel('Kieli').selectOption('en');
  await expect(page.getByRole('button', { name: 'Lobby', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Most popular games' })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Wallet', exact: true }).click();
  // Changing currency converts the amount at the fixed ECB rate: 100 000 $ is 92 123 €.
  await page.getByLabel('Currency').selectOption('EUR');
  await expect(page.locator('.balance-value')).toHaveText(/^92\s123\s€$/);
  expect(await axeViolations(page)).toEqual([]);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Lobby', exact: true })).toBeVisible();
  await expect(page.locator('.balance-value')).toHaveText(/€/);
  // The Net worth plate opens a quick menu with euro, dollar and Swedish and Norwegian kronor.
  await page.locator('button.balance').click();
  const menu = page.getByRole('group', { name: 'Currency' });
  await expect(menu.getByRole('button')).toHaveCount(4);
  await expect(menu.getByRole('button', { name: /EUR/ })).toHaveAttribute('aria-pressed', 'true');
  expect(await axeViolations(page)).toEqual([]);
  await menu.getByRole('button', { name: /SEK/ }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('.balance-value')).toHaveText(/^1\s038\s640\s(kr|SEK)$/);
  await page.locator('button.balance').click();
  await page.getByRole('group', { name: 'Currency' }).getByRole('button', { name: /USD/ }).click();
  await expect(page.locator('.balance-value')).toHaveText(/\$/);
  // The currency is locked while a roulette spin or a hand is in play; here a mines round.
  await page.getByRole('button', { name: 'Lobby', exact: true }).click();
  await page.getByLabel('Search games').fill('Mines');
  await page.locator('.g-open').first().click();
  await page.getByRole('button', { name: 'Start the round' }).click();
  await page.locator('button.balance').click();
  const locked = page.getByRole('group', { name: 'Currency' });
  await expect(locked.getByRole('button', { name: /EUR/ })).toBeDisabled();
  await expect(locked).toContainText('middle of a round');
  expect(await axeViolations(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Lobby', exact: true }).click();
  for (const lang of ['sv', 'et', 'no', 'ru', 'fi']) {
    await page.getByLabel(/Kieli|Language|Språk|Keel|Язык/).selectOption(lang);
    if (lang === 'ru') {
      await expect(page.getByRole('button', { name: 'Лобби', exact: true })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), lang).toBe(true);
  }
  await expect(page.getByRole('button', { name: 'Aula', exact: true })).toBeVisible();
});

test('the gold rush slot has a hold and win bonus that can be bought', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Aula', exact: true }).click();
  await page.getByLabel('Hae peliä').fill('Kultakuume');
  await page.locator('.g-open').first().click();
  await expect(page.getByRole('heading', { name: 'Kultakuume' })).toBeVisible();
  await expect(page.locator('.jackpot')).toHaveCount(4);
  expect(await axeViolations(page)).toEqual([]);
  // Buying costs 16 bets (16 x 90 = 1 440) and starts with six locked coins.
  await page.getByRole('button', { name: /Osta bonuspeli/ }).click();
  await expect(page.locator('.hw-coin')).toHaveCount(6);
  await expect(page.locator('.result-line')).toContainText('Bonuspeli! 6 kolikkoa lukittu.');
  expect(await axeViolations(page)).toEqual([]);
  // The currency is locked while the bonus runs.
  await page.locator('button.balance').click();
  await expect(page.getByRole('group', { name: 'Valuutta' }).getByRole('button', { name: /EUR/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ohita' }).click();
  await expect(page.locator('.result-line')).toContainText('Bonuspeli maksoi');
  const coins = await page.locator('.hw-coin').count();
  expect(coins).toBeGreaterThanOrEqual(6);
  // The balance changed by exactly the prize minus the price.
  const digits = async (selector: string) => Number((await page.locator(selector).innerText()).replace(/\D/g, ''));
  const prize = await digits('.hw-total strong');
  expect(prize).toBeGreaterThanOrEqual(6 * 18);
  expect(await digits('.balance-value')).toBe(100_000 - 1_440 + prize);
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole('button', { name: 'Jatka peliä' }).click();
  await expect(page.getByRole('button', { name: 'Pyöräytä kelat' })).toBeEnabled();
  // A normal spin still works and pays through the same path.
  await page.getByRole('button', { name: 'Pyöräytä kelat' }).click();
  await expect(page.locator('.result-line')).not.toHaveText('Pyörii…', { timeout: 8000 });
});

test('blackjack has chips up to 200k', async ({ page }) => {
  await enter(page);
  const chips = page.locator('.chips .chip');
  await expect(chips).toHaveCount(9);
  await expect(chips.nth(5)).toHaveText('+50k');
  await expect(chips.nth(6)).toHaveText('+100k');
  await expect(chips.nth(7)).toHaveText('+150k');
  await expect(chips.nth(8)).toHaveText('+200k');
  const bet = async () => Number((await page.locator('.bet-value').first().innerText()).replace(/\D/g, ''));
  const before = await bet();
  await chips.nth(5).click();
  expect(await bet()).toBe(before + 50_000);
  // 100 000 more would be above the starting balance of 100 000, so the chip is off.
  await expect(chips.nth(6)).toBeDisabled();
  await expect(chips.nth(8)).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axeViolations(page)).toEqual([]);
});

test('the most popular games are a deck of glass cards in depth', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Aula', exact: true }).click();
  const cards = page.locator('.g-deck .g-tile');
  await expect(cards).toHaveCount(6);
  const depth = (i: number) => cards.nth(i).evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--x')));
  // The first card starts in the middle (near), and the next ones wait further back.
  await expect.poll(async () => Math.abs(await depth(0))).toBeLessThan(0.2);
  expect(await depth(1)).toBeGreaterThan(0.9);
  // Swiping the deck brings another card to the middle.
  await page.locator('.g-deck').evaluate((el) => el.scrollTo({ left: 198 * 2 }));
  await expect.poll(async () => Math.abs(await depth(2))).toBeLessThan(0.2);
  expect(await depth(0)).toBeLessThan(-1.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await axeViolations(page)).toEqual([]);
  // A card in the deck still opens its game.
  await cards.nth(2).locator('.g-open').click();
  await expect(page.locator('.dice-board')).toBeVisible();
});


test('every slot has its own bonus game, and each kind can be bought and played', async ({ page }) => {
  test.setTimeout(120_000);
  await enter(page);
  const digits = async (selector: string) => Number((await page.locator(selector).innerText()).replace(/\D/g, ''));
  const open = async (name: string) => {
    await page.getByRole('button', { name: 'Aula', exact: true }).click();
    await page.getByLabel('Hae peliä').fill(name);
    await page.locator('.g-open').first().click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
  };
  /** Buys the bonus, plays it with `play` and checks that the balance moved by prize minus price. */
  const buyAndPlay = async (title: string, bets: number, play: () => Promise<void>) => {
    const before = await digits('.balance-value');
    await expect(page.getByRole('button', { name: /Osta bonuspeli/ })).toContainText(String(bets * 90).replace(/(\d)(\d{3})$/, '$1'));
    await page.getByRole('button', { name: /Osta bonuspeli/ }).click();
    await expect(page.locator('.hw-title')).toHaveText(title);
    expect(await axeViolations(page)).toEqual([]);
    await play();
    await expect(page.locator('.result-line')).toContainText('Bonuspeli maksoi');
    const prize = await digits('.hw-total strong');
    expect(await digits('.balance-value')).toBe(before - bets * 90 + prize);
    expect(await axeViolations(page)).toEqual([]);
    await page.getByRole('button', { name: 'Jatka peliä' }).click();
    await expect(page.getByRole('button', { name: 'Pyöräytä kelat' })).toBeEnabled();
    return prize;
  };

  // Free spins: five spins with an expanding special symbol; bonus tokens can add more.
  await open('Faaraon aarre');
  await expect(page.locator('summary').first()).toHaveText('Bonuspeli: Kirjan kierrokset');
  expect(await axeViolations(page)).toEqual([]);
  await buyAndPlay('Kirjan kierrokset', 13, async () => {
    await expect(page.locator('.fs-special')).toBeVisible();
    await page.getByRole('button', { name: 'Ohita' }).click();
    await expect(page.locator('.hw-respins')).toContainText(/(\d+)\/\1/);
    expect(Number((await page.locator('.hw-respins').innerText()).split('/')[0])).toBeGreaterThanOrEqual(5);
  });

  // Sticky wilds: a wild that lands stays, so the last spin shows every wild of the bonus.
  await open('Jäinen pohjola');
  await buyAndPlay('Jäätyvät villit', 16, async () => {
    await page.getByRole('button', { name: 'Ohita' }).click();
    await expect(page.locator('.hw-respins')).toContainText('6/6');
  });

  // A walking wild reel: on the last of four spins it stands on the second reel.
  await open('Viidakon kuningas');
  await buyAndPlay('Leijonan kierrokset', 17, async () => {
    await page.getByRole('button', { name: 'Ohita' }).click();
    await expect(page.locator('.hw-respins')).toContainText('4/4');
    await expect(page.locator('.reel').nth(1).locator('.cell.wild-reel')).toHaveCount(3);
    await expect(page.locator('.cell.wild-reel')).toHaveCount(3);
  });

  // A board the player taps: ten treasures and three skulls, and the first skull ends the game.
  await open('Merirosvojen lahti');
  const treasure = await buyAndPlay('Aarrearkut', 16, async () => {
    await expect(page.locator('button.b-tile')).toHaveCount(13);
    for (let i = 0; i < 13 && !(await page.getByRole('button', { name: 'Jatka peliä' }).isVisible()); i++) await page.locator('button.b-tile').first().click();
    await expect(page.locator('.b-tile.bad')).toHaveCount(1);
  });
  expect(treasure).toBeGreaterThanOrEqual(90);

  // A board that plays by itself: the wheel lands on one multiplier.
  await open('Suuri sirkus');
  const wheel = await buyAndPlay('Onnenpyörä', 14, async () => {
    await expect(page.locator('.b-tile')).toHaveCount(12);
    await expect(page.getByRole('button', { name: 'Jatka peliä' })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.b-tile.active')).toHaveCount(1);
  });
  expect(wheel).toBeGreaterThanOrEqual(3 * 90);

  // Five candies fall into nine jars, so a jar is usually hit more than once. The game must still end by itself.
  await open('Karkkimaa');
  const candy = await buyAndPlay('Karkkisade', 13, async () => {
    await expect(page.locator('.b-tile')).toHaveCount(9);
    await expect(page.getByRole('button', { name: 'Jatka peliä' })).toBeVisible({ timeout: 20_000 });
  });
  expect(candy).toBeGreaterThanOrEqual(5 * 45);

  // The gamble: collecting at once keeps the first prize.
  await open('Neonyö');
  const kept = await buyAndPlay('Tuplaa tai kuittaa', 14, async () => {
    await expect(page.getByRole('button', { name: 'Tuplaa (5 jäljellä)' })).toBeVisible();
    await page.getByRole('button', { name: /Kuittaa/ }).click();
  });
  expect(kept).toBeGreaterThanOrEqual(4 * 90);
  // Doubling until it ends leaves either nothing or the first prize times 32.
  const doubled = await buyAndPlay('Tuplaa tai kuittaa', 14, async () => {
    for (let i = 0; i < 5 && !(await page.getByRole('button', { name: 'Jatka peliä' }).isVisible()); i++) await page.getByRole('button', { name: /Tuplaa/ }).click();
  });
  expect(doubled === 0 || doubled >= 4 * 90 * 32).toBe(true);

  // All twenty slots name a different bonus game.
  const names = new Set<string>();
  const slots = ['Kultakuume', 'Viikinkien saalis', 'Viidakon kuningas', 'Tähtien takana', 'Hedelmäkori', 'Lohikäärmeen luola', 'Karkkimaa', 'Noidan yö', 'Savannin ilta', 'Jäinen pohjola', 'Atlantis', 'Rock-ilta', 'Ritarien turnajaiset', 'Onnen puutarha', 'Dinojen laakso', 'Samurain tie'];
  for (const name of slots) {
    await open(name);
    names.add(await page.locator('summary').first().innerText());
    await expect(page.getByRole('button', { name: /Osta bonuspeli/ })).toBeVisible();
  }
  expect(names.size).toBe(slots.length);
});

test('slots come in different game types: cluster, pay-anywhere, ways and classic', async ({ page }) => {
  test.setTimeout(120_000);
  await enter(page);
  const digits = async (selector: string) => Number((await page.locator(selector).innerText()).replace(/\D/g, ''));
  const spinButton = page.getByRole('button', { name: 'Pyöräytä kelat' });
  for (const [name, kind, cells, label] of [
    ['Karkkimaa', 'cluster', 49, 'Lataus'],
    ['Noidan yö', 'scatter', 30, 'Kerroin'],
    ['Viikinkien saalis', 'ways', 15, '243 voittotapaa'],
    ['Neonyö', 'classic', 9, 'Kerroinkela'],
  ] as const) {
    await page.getByRole('button', { name: 'Aula', exact: true }).click();
    await page.getByLabel('Hae peliä').fill(name);
    await page.locator('.g-open').first().click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.locator(`.reels.k-${kind} .cell`)).toHaveCount(cells);
    await expect(page.locator('.hw-title')).toHaveText(label);
    expect(await axeViolations(page)).toEqual([]);

    // Three spins: each one costs the bet and pays what the result line says.
    for (let i = 0; i < 3; i++) {
      const before = await digits('.balance-value');
      await spinButton.click();
      await expect(page.locator(`.reels.k-${kind} .cell`)).toHaveCount(cells);
      await expect(page.locator('.result-line')).toContainText(/Voitit|Ei voittoa|Bonuspeli|Napauta/, { timeout: 30_000 });
      const line = await page.locator('.result-line').innerText();
      if (/Bonuspeli|Napauta/.test(line)) break; // a bonus started by chance (a pick game asks for a tap); other tests cover bonuses
      const won = line.startsWith('Voitit') ? Number(line.split('·')[0].replace(/\D/g, '')) : 0;
      expect(await digits('.balance-value'), `${name} spin ${i}`).toBe(before - 90 + won);
      await page.getByRole('button', { name: /Iso voitto|Megavoitto|Jättivoitto/ }).click({ timeout: 300 }).catch(() => {});
      await expect(spinButton).toBeEnabled();
    }
    if (kind === 'classic' && (await spinButton.isVisible())) await expect(page.locator('.fs-mult')).toHaveText(/^×[1235]$/);

    // The pay table belongs to this game type.
    if (await spinButton.isVisible()) {
      await page.locator('summary', { hasText: 'Voittotaulukko' }).click();
      await expect(page.locator('.paytable-scroll thead th')).toHaveCount(kind === 'cluster' ? 9 : kind === 'classic' ? 2 : 4);
      await expect(page.locator('.paytable').last()).toContainText('Peruspelin palautus on');
      expect(await axeViolations(page)).toEqual([]);
    }
  }
});
