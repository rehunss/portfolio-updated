import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const content = JSON.parse(
  readFileSync(new URL('../src/content.json', import.meta.url), 'utf8')
) as typeof import('../src/content.json');

const sizes = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

for (const size of sizes) {
  test(`${size.width}x${size.height}: complete layout, assets, access and screenshots`, async ({ page }) => {
    await page.setViewportSize(size);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    const failures: string[] = [];
    page.on('response', (r) => {
      if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`);
    });

    await page.goto('./');
    await expect(page.locator('h1')).toContainText('Raihan Ramadhan');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(overflow).toBe(false);

    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 35));
      }
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
      scrollTo({ top: 0, behavior: 'instant' });
    });

    const broken = await page
      .locator('main img')
      .evaluateAll((imgs) => imgs.filter((i) => !(i as HTMLImageElement).naturalWidth).map((i) => (i as HTMLImageElement).src));
    expect(broken).toEqual([]);

    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    mkdirSync('qa', { recursive: true });
    writeFileSync(`qa/axe-${size.width}.json`, JSON.stringify(a11y.violations, null, 2));
    expect(a11y.violations).toEqual([]);

    await page.screenshot({ path: `qa/final-${size.width}-hero.png` });
    await page.screenshot({ path: `qa/final-${size.width}-full.png`, fullPage: true });

    for (const id of ['divia', 'tiriz', 'f1', 'experience', 'skills', 'contact']) {
      await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
      await page.screenshot({ path: `qa/final-${size.width}-${id}.png` });
    }

    const exp = await page
      .locator('#fikomnex .experience-highlights .metric strong')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(Math.abs(exp[0] - exp[1])).toBeLessThan(1);

    const pics = await page
      .locator('.experience-photo img')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
    for (const width of pics) {
      expect(width).toBeGreaterThan(size.width < 768 ? size.width - 60 : 350);
    }

    expect(errors).toEqual([]);
    expect(failures).toEqual([]);
  });
}

test('navigation deep links, active indicator, refresh, Back and Forward', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.work-index')).toContainText('401.1K views');
  await expect(page.locator('.work-index')).toContainText('10/11 KPIs met');
  await expect(page.locator('.work-index')).toContainText('91.4K+ solo views');

  await page.locator('.work-index a[href="#divia"]').click();
  await expect(page).toHaveURL(/#divia$/);
  await expect(page.locator('#divia')).toBeInViewport();
  await page.reload();
  await expect(page.locator('#divia')).toBeInViewport();

  await page.locator('.navigation a[href="#experience"]').click();
  await expect(page).toHaveURL(/#experience$/);
  await expect(page.locator('#experience')).toBeInViewport();
  await expect(page.locator('.navigation a[aria-current="location"]')).toHaveAttribute('href', '#experience');

  await page.goBack();
  await expect(page).toHaveURL(/#divia$/);
  await expect(page.locator('#divia')).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/#experience$/);
  await expect(page.locator('#experience')).toBeInViewport();
});

test('mobile menu, keyboard Escape, navigation and touch targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.locator('.menu-toggle');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await menu.click();
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Skills', exact: true }).click();
  await expect(page).toHaveURL(/#skills$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  const targets = await page
    .locator('button,a,summary')
    .evaluateAll((els) =>
      els
        .filter((e) => e.getBoundingClientRect().width && e.getBoundingClientRect().height)
        .map((e) => ({
          text: e.textContent?.trim(),
          w: e.getBoundingClientRect().width,
          h: e.getBoundingClientRect().height,
        }))
        .filter((e) => e.h < 43.5)
    );
  expect(targets).toEqual([]);
});

test('skip link and unobscured keyboard focus', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press('Tab');

  const focused = await page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    const r = e.getBoundingClientRect();
    return { outline: getComputedStyle(e).outlineStyle, y: r.top, bottom: r.bottom };
  });
  expect(focused.outline).not.toBe('none');
  expect(focused.y).toBeGreaterThanOrEqual(63);
});

for (const width of [390, 1440]) {
  test(`${width}: proof dialog focus trap, 5 focused Divia proofs, no duplicate links, Escape and return`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.locator('#divia').scrollIntoViewIfNeeded();
    const trigger = page.locator('#divia .project-story').getByRole('button', { name: 'View project proof' });
    await trigger.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close proof' })).toBeFocused();
    await expect(dialog.locator('.proof-choices button')).toHaveCount(5);

    const focusables = dialog.locator('a,button');
    const count = await focusables.count();
    for (let i = 0; i < count + 3; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true);
    }

    const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(a11y.violations).toEqual([]);

    const img = await dialog.locator('img').getAttribute('src');
    expect((await page.request.get(img!)).status()).toBe(200);
    await page.screenshot({ path: `qa/dialog-${width}.png` });
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();

    for (const id of ['fikomnex', 'hima', 'bem', 'theatre', 'ideation']) {
      const expTrigger = page.locator(`#${id} .media-proof`);
      await expTrigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('img')).toHaveAttribute('src', new RegExp(content.sources.find((s) => s.id === id)!.file));
      await page.getByRole('button', { name: 'Close proof' }).click();
      await expect(expTrigger).toBeFocused();
    }
  });
}

test('Divia post switcher, platform tabs, exact values, keyboard and URL restoration', async ({ page }) => {
  await page.goto('./#divia');
  const posts = page.locator('.post-results');
  await expect(posts).toContainText('Dec 22, 2026');

  // Default tab: Transport guide
  for (const value of ['12.8K', '209', '109', '7.9K', '179', '51', '@ditmawa.unpad']) {
    await expect(posts).toContainText(value);
  }
  const trigger = posts.getByRole('button', { name: 'View TikTok post analytics' });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('July 27, 2026');
  await expect(dialog).toContainText('December 22, 2026');
  await expect(dialog.locator('.proof-excerpt')).toContainText('209');
  await expect(dialog.getByRole('link', { name: 'Open metric excerpt' })).toHaveAttribute(
    'href',
    /divia-transport-tiktok-aug12.html$/
  );
  // Ensure duplicate View export excerpt link is NOT rendered when file === excerpt
  await expect(dialog.getByRole('link', { name: 'View export excerpt' })).toHaveCount(0);

  const excerptA11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(excerptA11y.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  // Switch to Campus tour tab and verify URL restoration
  await posts.getByRole('tab', { name: 'Campus tour', exact: true }).click();
  for (const value of ['12.5K', '644', '34', '4,254', '150', '6']) {
    await expect(posts).toContainText(value);
  }
  await page.reload();
  await expect(posts.getByRole('tab', { name: 'Campus tour', exact: true })).toHaveAttribute('aria-selected', 'true');

  // Switch to Event coverage tab
  await posts.getByRole('tab', { name: 'Event coverage', exact: true }).click();
  await expect(posts).toContainText('5,271');
  await expect(posts).toContainText('3,513');

  // Platform chart tabs
  const panel = page.locator('.platform-chart');
  await panel.getByRole('tab', { name: 'TikTok', exact: true }).click();
  await expect(panel).toContainText('401.1K');
  await expect(panel).toContainText('3.1K');
  await expect(panel).toContainText('+417');
  await expect(panel).toContainText('+31.5%');
  await expect(panel).toContainText('-20.0%');
  await expect(panel).toContainText('net follower acquisition accelerated');

  await panel.getByRole('tab', { name: 'TikTok', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel.getByRole('tab', { name: 'LinkedIn' })).toHaveAttribute('aria-selected', 'true');
  for (const x of ['490', '312', '160', '104']) {
    await expect(panel).toContainText(x);
  }
  await page.reload();
  await expect(panel.getByRole('tab', { name: 'LinkedIn' })).toHaveAttribute('aria-selected', 'true');

  await page.goBack();
  await expect(panel.getByRole('tab', { name: 'TikTok' })).toHaveAttribute('aria-selected', 'true');

  await panel.getByRole('tab', { name: 'Instagram', exact: true }).click();
  for (const x of ['22K', '11K', '133', '78', '2,853']) {
    await expect(panel).toContainText(x);
  }

  for (const evidence of content.sources.filter((x) => x.id.startsWith('divia-') && 'metricIds' in x)) {
    const response = await page.request.get(evidence.file);
    expect(response.status()).toBe(200);
    expect(await response.text()).toMatch(/team\/account/i);
  }
});

test('TIRIZ target and actual, separate scales, missed target and full KPI table', async ({ page }) => {
  await page.goto('./#tiriz');
  const panel = page.locator('.tiriz-chart');
  await expect(panel).toContainText('10 of 11 KPIs met or exceeded');
  await expect(panel).toContainText('1,725.6%');

  await panel.getByRole('tab', { name: 'Feed reach', exact: true }).click();
  await expect(panel).toContainText('814.1');
  await expect(panel).toContainText('81.41%');
  await expect(panel).toContainText('Below target');

  await panel.getByRole('tab', { name: 'Stories', exact: true }).click();
  await expect(panel).toContainText('300% of target');
  await expect(panel.locator('.comparison-row').first()).toContainText('40');
  await expect(panel.locator('.comparison-row').last()).toContainText('120');

  await panel.getByRole('tab', { name: 'TikTok views', exact: true }).click();
  await expect(panel).toContainText('214.73% of target');

  await panel.getByRole('tab', { name: 'Creator views' }).click();
  await expect(panel).toContainText('1,725.6%');

  await panel.getByText('View all 8 tracked KPIs', { exact: true }).click();
  await expect(panel.locator('table')).toContainText('accounts reached per feed post');

  await page.reload();
  await expect(panel.getByRole('tab', { name: 'Creator views' })).toHaveAttribute('aria-selected', 'true');
});

test('age composition exact values without echo tooltips', async ({ page }) => {
  await page.goto('./#divia');
  const panel = page.locator('.age-chart');
  await expect(panel).toContainText('61.0% in Jatinangor & Bandung');
  const rows = panel.locator('.age-row');
  expect(await rows.count()).toBe(7);
  for (let i = 0; i < 7; i++) {
    await expect(rows.nth(i)).toContainText(content.audience.rows[i].value.toFixed(1) + '%');
  }
});

test('system reduced motion support without navbar motion toggle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await expect(page.locator('.motion-control')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'on');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
  expect(await page.locator('#projects .chapter-heading').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
});

test('contact copy email feedback', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./#contact');
  const copyBtn = page.getByRole('button', { name: 'Copy email' });
  await copyBtn.click();
  await expect(page.getByRole('button', { name: 'Email copied' })).toBeVisible();
});

test('document responses, real contents, originals unchanged, desktop and mobile anchors', async ({ page, request }) => {
  for (const [file, original] of [
    ['CV_Raihan.pdf', '../09_Profil_dan_Portofolio/CV_Raihan.pdf'],
    ['TIRIZ_Laporan_Kampanye.pdf', '../01_TIRIZ/TIRIZ_Laporan_Kampanye.pdf'],
  ]) {
    const res = await request.get(`documents/${file}`);
    expect(res.status()).toBe(200);
    const body = await res.body();
    expect(body.subarray(0, 5).toString()).toBe('%PDF-');
    if (existsSync(original)) {
      expect(createHash('sha256').update(body).digest('hex')).toBe(
        createHash('sha256').update(readFileSync(original)).digest('hex')
      );
    }
  }

  const res = await request.get('documents/Raihan_Modern_Portfolio.pdf');
  expect(res.status()).toBe(200);
  expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    for (const file of ['CV_Raihan.pdf', 'Raihan_Modern_Portfolio.pdf', 'TIRIZ_Laporan_Kampanye.pdf']) {
      const a = page.locator(`a[href*="${file}"]`).first();
      await expect(a).toHaveAttribute('target', '_blank');
      expect(new URL((await a.getAttribute('href'))!, page.url()).pathname).toBe(`/portfolio-updated/documents/${file}`);
    }
  }
});

test('F1 Content Lab retention experiment, cross-platform tab, proof and URL restoration', async ({ page }) => {
  await page.goto('./#f1');
  const panel = page.locator('.f1-chart');
  await expect(panel).toContainText('30–48s hooks outperformed 60s+ cuts');
  await expect(panel).toContainText('39.4%');
  await expect(panel).toContainText('33.0K');
  expect(await page.locator('.scorecard-pill').count()).toBe(0);

  await panel.getByRole('tab', { name: 'TikTok vs. YouTube', exact: true }).click();
  await expect(panel).toContainText('83.3K');
  await expect(panel).toContainText('8,097');
  await expect(panel).toContainText('33.1h');

  await page.reload();
  await expect(panel.getByRole('tab', { name: 'TikTok vs. YouTube' })).toHaveAttribute('aria-selected', 'true');
});

test('shared PDF content, eleven pages, public links and no footer collisions', async ({ page }) => {
  await page.setViewportSize({ width: 1123, height: 794 });
  await page.goto('./?print=1');
  await page.evaluate(() => document.fonts.ready);
  const pages = page.locator('.pdf-page');
  expect(await pages.count()).toBe(11);

  const covers = page.locator('.pdf-post-covers img');
  await expect(covers).toHaveCount(6);
  await covers.evaluateAll(async (imgs) => Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())));

  for (let i = 0; i < 11; i++) {
    const p = pages.nth(i);
    const collision = await p.evaluate((el) => {
      const footer = el.querySelector('.pdf-footer')!.getBoundingClientRect();
      return [...el.children]
        .filter((c) => !c.classList.contains('pdf-footer'))
        .some((c) => c.getBoundingClientRect().bottom > footer.top - 8);
    });
    expect(collision, `PDF page ${i + 1} touches footer`).toBe(false);
  }

  for (const p of content.projects) {
    await expect(page.locator('.pdf-document')).toContainText(p.narrative);
  }
  for (const e of content.experience) {
    await expect(page.locator('.pdf-document')).toContainText(e.context);
    await expect(page.locator('.pdf-document')).toContainText(e.result);
  }

  const hrefs = await page.locator('.pdf-document a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
  expect(hrefs.some((h) => h.includes('localhost') || h.includes('127.0.0.1'))).toBe(false);
  expect(hrefs).toContain(content.settings.publicSiteUrl);
});
