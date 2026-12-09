import AxeBuilder from '@axe-core/playwright';
import { test, expect, routes, ratingChanges } from './fixtures';

for (const route of routes) {
  test(`scan ${route}`, async ({ page }, testInfo) => {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (route === '/problems') await expect(page.getByRole('status').filter({ hasText: 'Codeforces profile loaded' })).toBeVisible();
    if (route === '/projects/wordle-assistant') await expect(page.getByLabel('Terminal command', { exact: true })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze();
    if (results.violations.length) await testInfo.attach('axe-violations', { body: JSON.stringify(results.violations, null, 2), contentType: 'application/json' });
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target), details: nodes.map(node => node.failureSummary) }))).toEqual([]);
  });
}

test('skip link and route changes put keyboard focus in the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const contact = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Contact', exact: true });
  await contact.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Contact', exact: true })).toBeFocused();
  await expect(page).toHaveTitle(/Contact/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('mobile navigation opens by keyboard, closes with Escape and moves focus on navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const menu = nav.getByRole('button', { name: 'Menu', exact: true });
  const contact = nav.getByRole('link', { name: 'Contact', exact: true });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(contact).toBeHidden();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(contact).toBeHidden();
  await expect(menu).toBeFocused();
  await page.keyboard.press('Enter');
  await contact.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Contact', exact: true })).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('search and solved-problem pagination preserve their URL state', async ({ page }) => {
  await page.goto('/problems');
  const input = page.getByRole('searchbox', { name: 'Search problems' });
  await input.fill('no-matching-solution-12345');
  await expect(page.getByRole('status').filter({ hasText: '0 worked solutions found.' })).toBeVisible();
  await expect(input).toBeFocused();
  await expect(page.getByText('No problems match your search.')).toBeVisible();
  await expect(page).toHaveURL(/\?q=no-matching-solution-12345$/);

  const pages = page.getByRole('navigation', { name: 'Solved problems pages' });
  const solvedProblems = page.locator('#codeforces-solved-problems').getByRole('listitem');
  await expect(solvedProblems).toHaveCount(8);
  await pages.getByRole('button', { name: 'Next' }).click();
  await expect(pages.getByRole('status')).toHaveText('9–12 of 12');
  await expect(solvedProblems).toHaveCount(4);
  await expect(page).toHaveURL(/q=no-matching-solution-12345&solvedPage=2$/);
  await page.reload();
  await expect(input).toHaveValue('no-matching-solution-12345');
  await expect(pages.getByRole('status')).toHaveText('9–12 of 12');
  await pages.getByRole('button', { name: 'Previous' }).click();
  await expect(solvedProblems).toHaveCount(8);
  await expect(page).toHaveURL(/\?q=no-matching-solution-12345$/);
});

test('calendar shows daily counts through pointer interaction and a keyboard-accessible date field', async ({ page }) => {
  await page.goto('/problems');
  const calendar = page.getByRole('img', { name: 'Calendar of daily problems solved over the last year.', exact: true });
  await expect(calendar).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Point at or tap a square' })).toBeVisible();
  await calendar.locator('rect').last().hover();
  await expect(page.getByRole('status').filter({ hasText: /problems? solved on/ })).toBeVisible();
  await page.getByRole('heading', { level: 1 }).hover();
  await expect(page.getByRole('status').filter({ hasText: 'Point at or tap a square' })).toBeVisible();

  const date = page.getByLabel('Activity date');
  await expect(date).toBeHidden();
  await page.getByText('Find a day', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(date).toBeFocused();
  await date.fill(await date.getAttribute('max'));
  await expect(page.getByRole('status').filter({ hasText: /problems? solved on/ })).toBeVisible();
});

test('rating chart details are keyboard accessible, hoverable and dismissible', async ({ page }) => {
  await page.goto('/problems');
  const point = page.locator('svg[role="group"] circle').first();
  await expect(point).toBeVisible();
  await point.focus();
  const tooltip = page.locator('div.absolute').filter({ hasText: ratingChanges[0].contestName });
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  await point.hover();
  await expect(tooltip).toBeVisible();
  await tooltip.hover();
  await expect(tooltip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  await page.getByText('Show contests as a table', { exact: true }).click();
  await expect(page.getByRole('table', { name: 'Codeforces rated contest results' })).toBeVisible();
});

test('FASTA input errors and results are announced without moving focus', async ({ page }) => {
  await page.goto('/projects/fasta-analyzer');
  const input = page.getByRole('textbox', { name: 'Enter your FASTA sequence:' });
  await input.fill('not FASTA');
  const analyze = page.getByRole('button', { name: 'Analyze', exact: true });
  await analyze.focus();
  await page.keyboard.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('status')).toContainText('Please check');
  await expect(analyze).toBeFocused();
  await page.getByRole('button', { name: 'Load sample' }).click();
  await analyze.click();
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByRole('status')).toContainText('Analysis complete');
  await expect(page.getByRole('region', { name: 'FASTA analysis results' })).toContainText('SUMMARY STATS');
  await input.fill('Draft sequence');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'About', exact: true }).click();
  await page.goBack();
  await expect(input).toHaveValue('Draft sequence');
});

test('Wordle commands and prompts have readable labels and preserve keyboard focus', async ({ page }) => {
  await page.goto('/projects/wordle-assistant');
  const command = page.getByRole('textbox', { name: 'Terminal command', exact: true });
  await expect(command).toBeVisible();
  await command.click();
  await expect(command).toHaveCSS('outline-style', 'none');
  await expect(page.locator('.terminal-window')).not.toHaveCSS('box-shadow', 'none');
  await command.fill('python -m wordle');
  await page.keyboard.press('Enter');
  const guess = page.getByRole('textbox', { name: 'Wordle guess', exact: true });
  await expect(guess).toBeFocused();
  await guess.fill('apple');
  await page.keyboard.press('Enter');
  const feedback = page.getByRole('textbox', { name: 'Wordle feedback', exact: true });
  await expect(feedback).toBeFocused();
  await feedback.fill('ggggg');
  await page.keyboard.press('Enter');
  await expect(command).toBeFocused();
  await expect(page.getByRole('log', { name: 'Wordle terminal output' })).toContainText('Solved!');
});

test('Codeforces failure is announced and leaves the profile link usable', async ({ page }) => {
  await page.route('https://codeforces.com/api/**', route => route.abort());
  await page.goto('/problems');
  await expect(page.getByRole('status').filter({ hasText: 'Live stats could not be loaded' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'View Codeforces profile' })).toBeVisible();
});

test('Wordle loading failures are announced and can be retried', async ({ page }) => {
  await page.route('**/wordle_words_texts/words.txt', route => route.abort());
  await page.goto('/projects/wordle-assistant');
  await expect(page.getByRole('status')).toContainText('The word list could not be loaded');
  await page.unroute('**/wordle_words_texts/words.txt');
  await page.getByRole('button', { name: 'Reload the word list' }).click();
  await expect(page.getByRole('textbox', { name: 'Terminal command', exact: true })).toBeVisible();
});

test('keyboard focus is visible in forced colours and below the sticky header', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/projects/fasta-analyzer');
  const input = page.getByRole('textbox', { name: 'Enter your FASTA sequence:' });
  await input.focus();
  const focus = await input.evaluate(element => {
    const style = getComputedStyle(element);
    return { outline: style.outlineStyle, width: parseFloat(style.outlineWidth), top: element.getBoundingClientRect().top, headerBottom: document.querySelector('header').getBoundingClientRect().bottom };
  });
  expect(focus.outline).toBe('solid');
  expect(focus.width).toBeGreaterThanOrEqual(3);
  expect(focus.top).toBeGreaterThanOrEqual(focus.headerBottom);
  await page.goto('/projects/wordle-assistant');
  const command = page.getByRole('textbox', { name: 'Terminal command', exact: true });
  await command.focus();
  await expect(command).toHaveCSS('outline-style', 'none');
  await expect(page.locator('.terminal-window')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('.terminal-window')).toHaveCSS('outline-width', '3px');
});

test('pages reflow at 320 CSS pixels and with increased text spacing', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const route of ['/', '/about', '/contact', '/projects', '/problems', '/research', '/research/site-directed-mutagenesis', '/projects/wordle-assistant', '/projects/fasta-analyzer']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), route).toBe(true);
  }
});

test('Home and contact gradients keep readable text contrast at every supplied stop', async ({ page }) => {
  await page.goto('/');
  const surfaces = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    function toRgb(color) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }

    return [
      { selector: '#home-bg', text: 'main a.text-link' },
      { selector: '.home-contact', text: '.home-contact p' },
    ].map(({ selector, text }) => {
      const surface = document.querySelector(selector);
      const gradients = getComputedStyle(surface, '::before').backgroundImage + getComputedStyle(surface, '::after').backgroundImage;
      const stops = Array.from(gradients.matchAll(/rgb\(\d+,\s*\d+,\s*\d+\)/g), ([color]) => color);
      return {
        selector,
        foreground: toRgb(getComputedStyle(document.querySelector(text)).color),
        backgrounds: [getComputedStyle(surface).backgroundColor, ...stops].map(toRgb),
      };
    });
  });
  const luminance = rgb => {
    const linear = rgb.map(value => value / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  };
  for (const surface of surfaces) {
    expect(surface.backgrounds, surface.selector).toHaveLength(4);
    const foreground = luminance(surface.foreground);
    for (const background of surface.backgrounds) {
      const value = luminance(background);
      expect((Math.max(foreground, value) + 0.05) / (Math.min(foreground, value) + 0.05), surface.selector).toBeGreaterThanOrEqual(4.5);
    }
  }
});

for (const [overview, detail] of [
  ['/projects', '/projects/payment-review'],
  ['/problems', '/problems/codeforces-helpful-maths'],
  ['/research', '/research/site-directed-mutagenesis'],
]) {
  test(`wireframe is limited to the ${overview} overview`, async ({ page }) => {
    const wireframe = page.locator('#site-bg');
    await page.goto(`${overview}/`);
    await expect(wireframe).toBeVisible();

    await page.getByRole('main').locator(`a[href="${detail}"]`).first().click();
    await expect(page).toHaveURL(`${detail}`);
    await expect(wireframe).toHaveCount(0);

    await page.goBack();
    await expect(wireframe).toBeVisible();
  });
}

test.describe('motion controls', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('Research animation stops and resumes with the motion control', async ({ page }) => {
    await page.goto('/research');
    const canvas = page.locator('#site-bg');
    const snapshot = () => canvas.evaluate(element => element.toDataURL());
    const motion = page.getByRole('button', { name: 'Reduce motion', exact: true });

    const initialFrame = await snapshot();
    await expect.poll(snapshot).not.toBe(initialFrame);
    await motion.click();
    await expect(motion).toHaveAttribute('aria-pressed', 'true');
    const pausedFrame = await snapshot();
    await page.waitForTimeout(150);
    expect(await snapshot()).toBe(pausedFrame);
    await motion.click();
    await expect(motion).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(snapshot).not.toBe(pausedFrame);
  });

  test('manual reduced motion stops CSS and canvas animations and persists', async ({ page }) => {
    await page.addInitScript(() => {
      window.canvasDraws = 0;
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) { window.canvasDraws++; return clear.apply(this, args); };
    });
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Reduce motion', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    for (const surface of ['#home-bg', '.home-contact']) {
      expect(await page.locator(surface).evaluate(element => getComputedStyle(element, '::before').animationName)).toBe('none');
    }
    const count = await page.evaluate(() => window.canvasDraws);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.canvasDraws)).toBe(count);
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const reloadedCount = await page.evaluate(() => window.canvasDraws);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => page.evaluate(() => window.canvasDraws)).toBeGreaterThan(reloadedCount);
  });

  test('device reduced motion updates live, without a page reload', async ({ page }) => {
    await page.goto('/');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const toggle = page.getByRole('button', { name: 'Reduce motion (enabled by your device)', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toBeDisabled();
    for (const surface of ['#home-bg', '.home-contact']) {
      expect(await page.locator(surface).evaluate(element => getComputedStyle(element, '::before').animationName)).toBe('none');
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(page.getByRole('button', { name: 'Reduce motion', exact: true })).toHaveAttribute('aria-pressed', 'false');
  });
});
