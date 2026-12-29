import { assert, assertEqual } from '../lib/assert.mjs';
import { loadData } from '../lib/fixtures.mjs';

export function cards(page, prefix) {
  return page.locator(`main a:is(.roster-card, .link-tile)[href^="${prefix}"]`);
}

export function resultLinks(page) {
  // List/search entries render as "transmission" cards (was "panel-flat").
  return page.locator('main a.transmission[href]');
}

/** Whether the browser is at this address of the site; the language in it (?lang=) does not count. */
export function at(href) {
  return (url) => withoutLang(url).endsWith(href);
}

function withoutLang(address) {
  const url = new URL(address);
  const query = url.search.slice(1).split('&').filter((pair) => pair && !pair.startsWith('lang=')).join('&');
  return `${url.origin}${url.pathname}${query ? `?${query}` : ''}${url.hash}`;
}

export async function submitForm(page, form) {
  const before = withoutLang(page.url());
  // The visible submit control is often sr-only and covered by a label, so
  // clicking it times out. requestSubmit() fires the same submit/navigation.
  await form.evaluate((element) => element.requestSubmit());
  await page
    .waitForURL((url) => withoutLang(url) !== before, { timeout: 15000 })
    .catch(() => {});
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForSelector('#main-content', { timeout: 15000 });
  await page.waitForTimeout(350);
}

/** Cards of the characters or Tidemarks in the game, without the upcoming ones. */
export function rosterCards(page, prefix) {
  return page.locator(`main a.roster-card[href^="${prefix}"]`);
}

/**
 * The options of a filter group. Filters are radio pills in one GET form; the
 * empty value means "all".
 */
export async function filterOptions(page, name) {
  return page
    .locator(`main form[method="GET"] input[type="radio"][name="${name}"]`)
    .evaluateAll((inputs) =>
      inputs.map((input) => ({ value: input.value, label: (input.closest('label')?.textContent ?? '').trim() }))
    );
}

/**
 * Picks a filter pill (the first one with a value by default) and waits for the
 * list it applies. Picking must submit the form by itself, so nothing else does.
 */
export async function pickFilter(page, name, value = null) {
  const options = await filterOptions(page, name);
  const option = options.find((entry) => (value === null ? entry.value !== '' : entry.value === String(value)));
  assert(option, `No ${value === null ? 'non-empty option' : `option "${value}"`} found for the ${name} filter`);
  assert(option.label.length > 0, `Option "${option.value}" of the ${name} filter has no label`);
  const pill = (entry) =>
    page
      .locator(`main form[method="GET"] label:has(input[type="radio"][name="${name}"][value="${entry.value}"])`)
      .first();
  const applied = (url) => (url.searchParams.get(name) ?? '') === option.value;
  // A pill can be clicked before hydration is complete: the choice is then marked
  // but not applied. Pick another one in between so that the next click counts.
  for (let attempt = 0; attempt < 6 && !applied(new URL(page.url())); attempt += 1) {
    if (attempt > 0) {
      await page.locator('main form[method="GET"]').first().evaluate((form) => form.reset());
      await page.waitForTimeout(300);
    }
    await pill(option).click();
    await page.waitForURL(applied, { timeout: 2500 }).catch(() => {});
  }
  assert(applied(new URL(page.url())), `Picking "${option.label}" did not apply the ${name} filter: ${page.url()}`);
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForFunction(
    ([field, wanted]) =>
      document.querySelector(`main form[method="GET"] input[name="${field}"][value="${wanted}"]`)?.checked === true,
    [name, option.value],
    { timeout: 15000 }
  );
  await page.waitForTimeout(350);
  return option;
}

export async function mainHeading(page) {
  const heading = page.locator('main h1').first();
  await heading.waitFor({ state: 'visible', timeout: 15000 });
  return (await heading.textContent())?.trim() ?? '';
}

/** Moves a range control and waits until the page shows the new value. */
export async function setRange(page, target, value, readValue = rangeOutput) {
  const control = typeof target === 'string' ? page.locator(target) : target;
  const expected = String(value);
  // A range control can be visible before Svelte hydration is complete.
  // Retry until the shown value follows it instead of racing hydration.
  let shown = '';
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await control.evaluate((element, nextValue) => {
      element.value = String(nextValue);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
    await page.waitForTimeout(250);
    shown = await readValue(control);
    if (shown === expected) return;
  }
  assertEqual(shown, expected, `The page shows ${shown || 'nothing'} after moving the range control to ${expected}`);
}

/** The chosen value of a text like "3/6" beside a slider. */
async function chosen(locator) {
  return ((await locator.first().textContent()) ?? '').trim().split('/')[0];
}

/** The value a labelled range control shows in its own <output>. */
async function rangeOutput(control) {
  return chosen(control.locator('xpath=..').locator('output'));
}

/** The level slider over the stats of a character, an enemy or a Tidemark. */
export function levelSlider(page) {
  return page.locator('main').getByRole('slider', { name: 'Choose level', exact: true });
}

/** Moves the level slider and returns the stats the page lists for that level. */
export async function setLevel(page, level) {
  const slider = levelSlider(page);
  await setRange(page, slider, level, (control) => chosen(control.locator('xpath=preceding-sibling::div[1]').locator('.range-value')));
  const rows = await slider
    .locator('xpath=following-sibling::dl[1]/div')
    .evaluateAll((items) =>
      items.map((item) => [item.querySelector('dt')?.textContent?.trim() ?? '', item.querySelector('dd')?.textContent?.trim() ?? ''])
    );
  return Object.fromEntries(rows);
}

/** Opens the table of every level beside the level slider, and returns its number of rows. */
export async function openLevelTable(page) {
  const button = levelSlider(page).locator('xpath=preceding-sibling::div[1]').locator('button[aria-haspopup="dialog"]');
  assert(await button.isVisible(), 'The button of the level table is not visible');
  const dialog = page.locator('main dialog[open]');
  await clickUntil(page, button, async () => (await dialog.count()) === 1, 'The level table did not open');
  const rows = await dialog.locator('table.data-table tbody tr').count();
  await page.keyboard.press('Escape');
  assertEqual(await dialog.count(), 0, 'Escape did not close the level table');
  return rows;
}

/** Clicks a control until it takes effect: one clicked before hydration does nothing. */
export async function clickUntil(page, control, done, message) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await control.click();
    await page.waitForTimeout(200);
    if (await done()) return;
  }
  assert(false, message);
}

/** Abyss towers with support buffs: the permanent routes and the seasons of the others. */
export function abyssTowers() {
  const routes = loadData('systems')?.abyss?.routes ?? [];
  return routes
    .flatMap((route) => (route.tower ? [{ ...route.tower, path: route.path }] : route.seasons ?? []))
    .filter((tower) => tower.buffs?.length)
    .map((tower) => ({ path: tower.path, buffs: tower.buffs }));
}

/** Opens the support buffs of an Abyss tower and returns the text of each card. */
export async function abyssSupports(ctx, path) {
  await ctx.goto(path);
  const tab = ctx.page.locator('main').getByRole('tab', { name: /^Support effects/ });
  assertEqual(await tab.count(), 1, `${path} has no tab with the support effects`);
  await clickUntil(
    ctx.page,
    tab,
    async () => (await tab.getAttribute('aria-selected')) === 'true',
    `The support effects of ${path} did not open`
  );
  return ctx.page.locator('main ul > li.tile').evaluateAll((items) => items.map((item) => (item.innerText ?? '').trim()));
}

export async function overflowSnapshot(page) {
  return page.evaluate(() => ({
    innerWidth: window.innerWidth,
    documentScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth
  }));
}

export async function assertNoRootOverflow(page, label) {
  const snapshot = await overflowSnapshot(page);
  assert(
    snapshot.documentScrollWidth <= snapshot.innerWidth + 2,
    `${label} has horizontal overflow at ${snapshot.innerWidth}px: documentWidth=${snapshot.documentScrollWidth}`,
    snapshot
  );
  return snapshot;
}

export async function brokenVisibleImages(page) {
  return page.evaluate(() => {
    const viewportHeight = window.innerHeight;
    return [...document.images]
      .filter((image) => {
        const rect = image.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top < viewportHeight * 1.5 && rect.bottom > -viewportHeight;
      })
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => ({
        src: image.currentSrc || image.src,
        alt: image.alt,
        width: image.width,
        height: image.height
      }))
      .slice(0, 20);
  });
}

export async function accessibilitySnapshot(page) {
  return page.evaluate(() => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      // A11Y checks target *visible* interactive controls. Visually clipped helpers
      // (the 1x1 sr-only keep-Enter-working submit buttons) have no clickable center
      // a sighted user can aim at, so they are not visible controls by definition.
      return (
        // False inside a closed <details>, whose content keeps its boxes.
        element.checkVisibility() &&
        style.visibility !== 'hidden' &&
        rect.width > 1 &&
        rect.height > 1
      );
    };

    const selectorFor = (element) => {
      if (element.id) return `#${CSS.escape(element.id)}`;
      const parts = [];
      let node = element;
      while (node && node.nodeType === 1 && parts.length < 4) {
        let part = node.tagName.toLowerCase();
        if (typeof node.className === 'string' && node.className.trim()) {
          const classes = node.className.trim().split(/\s+/).filter(Boolean).slice(0, 2);
          if (classes.length) part += `.${classes.map((value) => CSS.escape(value)).join('.')}`;
        }
        parts.unshift(part);
        node = node.parentElement;
      }
      return parts.join(' > ');
    };

    const accessibleName = (element) => {
      const aria = element.getAttribute('aria-label');
      if (aria?.trim()) return aria.trim();
      const labelledBy = element.getAttribute('aria-labelledby');
      if (labelledBy) {
        const text = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
          .trim();
        if (text) return text;
      }
      if (element.labels && element.labels.length) {
        const text = [...element.labels].map((label) => label.textContent ?? '').join(' ').trim();
        if (text) return text;
      }
      const title = element.getAttribute('title');
      if (title?.trim()) return title.trim();
      const alt = element.getAttribute('alt');
      if (alt?.trim()) return alt.trim();
      if (element.tagName === 'INPUT') {
        const type = (element.getAttribute('type') || 'text').toLowerCase();
        if (type === 'hidden') return 'hidden';
        if (['submit', 'button', 'reset'].includes(type)) {
          const value = element.getAttribute('value');
          if (value?.trim()) return value.trim();
        }
        const placeholder = element.getAttribute('placeholder');
        if (placeholder?.trim()) return placeholder.trim();
      }
      return (element.innerText || element.textContent || '').trim();
    };

    const interactive = [
      ...document.querySelectorAll(
        'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="menuitem"]'
      )
    ].filter((element) => visible(element) && !element.closest('[aria-hidden="true"]'));

    const unnamed = [];
    for (const element of interactive) {
      if (!accessibleName(element)) {
        unnamed.push({
          tag: element.tagName.toLowerCase(),
          type: element.getAttribute('type'),
          id: element.id || null,
          className: typeof element.className === 'string' ? element.className : '',
          selector: selectorFor(element)
        });
        if (unnamed.length >= 30) break;
      }
    }

    const missingAlt = [...document.images]
      .filter((image) => !image.hasAttribute('alt'))
      .map((image) => ({ src: image.currentSrc || image.src, selector: selectorFor(image) }))
      .slice(0, 30);

    const resolvedHeadingCount = document.querySelectorAll('h1').length;
    const h1Texts = [...document.querySelectorAll('h1')].map((heading) => heading.textContent?.trim() ?? '');

    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))].slice(0, 30);

    // Scrolled out of its own list: not on the screen, so nothing covers it.
    const clippedAway = (element, x, y) => {
      for (let child = element; child.parentElement; child = child.parentElement) {
        if (getComputedStyle(child).position === 'fixed') return false;
        const box = child.parentElement;
        if (box === document.body || getComputedStyle(box).overflow === 'visible') continue;
        const edge = box.getBoundingClientRect();
        if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) return true;
      }
      return false;
    };

    const obscured = [];
    for (const element of interactive) {
      if (obscured.length >= 20) break;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.top < 0 || rect.left < 0 || rect.bottom > innerHeight || rect.right > innerWidth) continue;
      if (getComputedStyle(element).pointerEvents === 'none') continue;
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      if (clippedAway(element, x, y)) continue;
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === element || element.contains(hit)) continue;
      if (hit === document.documentElement || hit === document.body) continue;
      if (hit.closest('[aria-hidden="true"]')) continue;
      obscured.push({
        tag: element.tagName.toLowerCase(),
        selector: selectorFor(element),
        coveredBy: selectorFor(hit)
      });
    }

    return {
      unnamed,
      missingAlt,
      resolvedHeadingCount,
      h1Texts,
      duplicateIds,
      obscured,
      interactiveCount: interactive.length
    };
  });
}

/**
 * Exercises the dynamic/still splash toggle: it must exist only when both
 * forms are present, switch the served source instantly, keep the rendered
 * box stable and persist the choice.
 */
export async function exerciseSplashToggle(page) {
  const figure = page.locator('figure[data-splash-mode]').first();
  const toggle = page.locator('[data-splash-toggle]').first();
  assertEqual(await toggle.count(), 1, 'Splash mode toggle is missing where both art forms exist');
  const image = figure.locator('img').first();
  const snapshot = async () => ({
    mode: await figure.getAttribute('data-splash-mode'),
    src: await image.getAttribute('src'),
    pressed: await toggle.getAttribute('aria-pressed'),
    box: await image.boundingBox()
  });
  const before = await snapshot();
  await toggle.click();
  await page.waitForTimeout(200);
  const after = await snapshot();
  assert(before.mode !== after.mode, `Splash mode did not change from ${before.mode}`);
  assert(before.pressed !== after.pressed, 'The splash toggle does not report its new state');
  assert(before.src !== after.src, 'Splash image source did not change');
  assertEqual(
    Math.round(after.box?.width ?? 0),
    Math.round(before.box?.width ?? 0),
    'Splash toggle shifted the layout horizontally'
  );
  assertEqual(
    Math.round(after.box?.height ?? 0),
    Math.round(before.box?.height ?? 0),
    'Splash toggle shifted the layout vertically'
  );
  assertEqual(
    await page.evaluate(() => localStorage.getItem('st-splash-mode')),
    after.mode,
    'Splash mode preference was not persisted'
  );
  await toggle.click();
  await page.waitForTimeout(200);
  const back = await snapshot();
  assertEqual(back.mode, before.mode, 'Splash mode did not toggle back');
  return { initial: before.mode, toggled: after.mode };
}
