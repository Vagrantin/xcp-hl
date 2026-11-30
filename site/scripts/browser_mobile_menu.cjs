// CI-only regression for xcp-hl#298. Use the real Hugo output and theme JS.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, headless: true});
  try {
    const page = await browser.newPage();
    fs.mkdirSync('browser-evidence', {recursive: true});
    for (const lang of ['', 'fr/', 'ja/', 'es/', 'de/']) {
      const code = lang.replace('/', '') || 'en';
      const manual = `/${lang}docs/guides/`;
      const release = `/${lang}docs/reference/release-matrix/`;
      for (const width of [320, 390, 767]) {
        await page.setViewportSize({width, height: 844});
        for (const route of ['', 'docs/', 'docs/guides/', 'docs/guides/first-login/']) {
          await page.goto(`http://127.0.0.1:8766/${lang}${route}`, {waitUntil: 'networkidle'});
          await page.locator('.hextra-hamburger-menu').click();
          const sidebar = page.locator('.hextra-sidebar-container');
          assert.equal(await sidebar.getAttribute('aria-hidden'), 'false');
          // Guides lives under Documentation; open that branch when it starts closed.
          const docs = sidebar.locator(`a[href="/${lang}docs/"]:visible`).first().locator('xpath=../..');
          const docsToggle = docs.locator(':scope > .hextra-sidebar-item button');
          if (await docsToggle.count() && await docsToggle.getAttribute('aria-expanded') === 'false') {
            await docsToggle.scrollIntoViewIfNeeded();
            await docsToggle.click();
          }
          const entry = sidebar.locator(`a[href="${manual}"]:visible`);
          assert.equal(await entry.count(), 1, `${code} ${width}px ${route}: duplicate manual`);
          assert.equal(await sidebar.locator(`a[href="${release}"]:visible`).count(), 1,
            `${code} ${width}px ${route}: duplicate release matrix`);
          const group = entry.locator('xpath=../..');
          const toggle = group.locator(':scope > .hextra-sidebar-item button');
          assert.equal(await toggle.count(), 1, 'manual must remain expandable');
          const chapter = group.locator(`a[href="${manual}first-login/"]:visible`);
          assert.equal(await chapter.count(), 1, 'manual chapters missing');
          await toggle.scrollIntoViewIfNeeded();
          // On home/docs pages the manual starts closed; on chapter pages it
          // opens to reveal the active page. Clipped anchors still match
          // Playwright's :visible, so check the subtree height as well.
          if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
          assert(await group.locator(':scope > .hextra-sidebar-children').evaluate(el => el.clientHeight > 0),
            'manual chapters did not become reachable');
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
          assert.equal(await group.locator(':scope > .hextra-sidebar-children').evaluate(el => el.clientHeight), 0,
            'manual subtree did not collapse');
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
          assert(await group.locator(':scope > .hextra-sidebar-children').evaluate(el => el.clientHeight > 0),
            'manual subtree did not expand');
          if (route === 'docs/guides/first-login/') {
            assert(await chapter.evaluate(el => el.classList.contains('hextra-sidebar-active-item')),
              'current chapter lost its active state');
          }
          if (width === 390 && route === 'docs/guides/') {
            await entry.scrollIntoViewIfNeeded();
            await page.screenshot({path: `browser-evidence/mobile-menu-${code}.png`});
          }
          await chapter.click();
          await page.waitForURL(`**${manual}first-login/`);
          assert.equal(await page.locator('main h1').count(), 1);
        }
      }
      // Desktop reaches Guides through the Documentation navbar entry and the sidebar.
      await page.setViewportSize({width: 1440, height: 1000});
      await page.goto(`http://127.0.0.1:8766/${lang}docs/guides/first-login/`, {waitUntil: 'networkidle'});
      assert(await page.locator(`a[href="/${lang}docs/"]:visible`).count() >= 1, "Documentation link missing");
      assert.equal(await page.locator(`.hextra-sidebar-container a[href="${manual}"]:visible`).count(), 1);
      console.log(`PASS: ${code} mobile menu: one expandable Guides section, unique release matrix, chapter navigation and desktop links`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
