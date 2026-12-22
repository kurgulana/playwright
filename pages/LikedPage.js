const { expect } = require('@playwright/test');

const FAVORITES_PATH = '/user/favorites';
const VIDEO_PATH_RE = /^\/[a-z0-9]+$/i;
const ORIGIN = 'https://deovr.com';
const POLL_INTERVALS = [200, 300, 400, 500];
const TIMEOUT = 30_000;

class LikedPage {
  constructor(page) {
    this.page = page;
    this.link = page
      .getByRole('link', { name: 'Liked', exact: true })
      .and(page.locator(`a[href="${FAVORITES_PATH}"]`))
      .filter({ visible: true })
      .first();
    this.heading = page.locator('h1');
    this.activeTab = page
      .locator(`a[href="${FAVORITES_PATH}"][aria-current="page"]`)
      .and(page.getByRole('link', { name: 'Videos', exact: true }))
      .filter({ visible: true })
      .first();
    this.guestMessage = page.getByText('Save what you love');
    this.titleLinks = page
      .locator('[class*="contentBody"] > div')
      .filter({ has: page.getByRole('heading', { level: 1, name: 'Liked', exact: true }) })
      .locator(':scope > ul')
      .first()
      .locator(':scope > li > article a[class*="previewTitleLink"]');
  }

  #isAt(path) {
    const url = new URL(this.page.url());
    return url.origin === ORIGIN && (path === undefined || url.pathname === path);
  }

  async open() {
    await expect.poll(() => this.#isAt(), {
      message: 'Страница должна быть на https://deovr.com',
      intervals: POLL_INTERVALS,
      timeout: TIMEOUT,
    }).toBe(true);
    await this.link.click();
    await expect.poll(() => this.#isAt(FAVORITES_PATH), {
      message: `Ожидался https://deovr.com${FAVORITES_PATH}`,
      intervals: POLL_INTERVALS,
      timeout: TIMEOUT,
    }).toBe(true);
    await expect(this.heading, 'Заголовок H1 должен быть «Liked»').toHaveText('Liked');
    await expect(this.activeTab, 'Вкладка Videos не активна').toBeVisible();
    await expect(this.guestMessage, 'Показан экран гостя: вход не выполнен').toHaveCount(0);
  }

  async openVideo() {
    const requested = process.env.DEOVR_VIDEO_PATH;
    if (requested !== undefined && !VIDEO_PATH_RE.test(requested)) {
      throw new Error('DEOVR_VIDEO_PATH должен иметь вид /abc123.');
    }

    const visibleLinks = this.titleLinks.filter({ visible: true });

    try {
      await visibleLinks.first().waitFor({ state: 'visible', timeout: 15_000 });
    } catch {
      throw new Error(
        'Предусловие не выполнено: в списке «Liked» нет видимых видео. ' +
          'Возможно, список пуст (добавьте видео в понравившиеся), страница недоступна ' +
          'или изменилась разметка (селектор ссылок с названиями устарел).',
      );
    }

    if (!this.#isAt()) {
      throw new Error('Предусловие не выполнено: страница «Liked» не на https://deovr.com.');
    }
    const origin = ORIGIN;
    const count = await visibleLinks.count();
    for (let i = 0; i < count; i++) {
      const link = visibleLinks.nth(i);
      const href = await link.getAttribute('href');
      if (!href) continue;

      let url;
      try {
        url = new URL(href, this.page.url());
      } catch {
        continue;
      }
      if (url.origin !== origin || !VIDEO_PATH_RE.test(url.pathname)) continue;
      if (requested && url.pathname !== requested) continue;

      const title = ((await link.textContent()) || '').replace(/\s+/g, ' ').trim();
      if (!title) continue;

      await link.click();
      return { path: url.pathname, title };
    }

    throw new Error(
      requested
        ? 'Предусловие не выполнено: запрошенного видео с непустым названием нет в списке «Liked» ' +
            '(или разметка ссылок изменилась).'
        : 'Предусловие не выполнено: в списке «Liked» нет корректных ссылок на видео ' +
            'того же origin с непустым названием (возможно, изменилась разметка).',
    );
  }
}

module.exports = LikedPage;
