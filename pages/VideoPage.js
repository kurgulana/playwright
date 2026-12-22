const { expect } = require('@playwright/test');

const ORIGIN = 'https://deovr.com';
const MIN_ADVANCE_SEC = 2;
const MIN_ADVANCES = 2;
const POLL_INTERVALS = [200, 300, 400, 500];
const TIMEOUT = 30_000;

// Левый счётчик вида "00:03/03:08" или "1:00:03 / 2:03:08" -> секунды.
function parseElapsed(text) {
  const match = /^\s*(\d+(?:\s*:\s*\d+){1,2})\s*\//.exec(text || '');
  if (!match) return null;
  return match[1].split(':').reduce((sum, part) => sum * 60 + Number(part), 0);
}

class VideoPage {
  constructor(page) {
    this.page = page;
    this.heading = page.locator('h1');
    this.overlay = page.getByTestId('player-overlay');
    this.firstPlay = page.getByTestId('first-play-btn');
    this.playPause = page.getByTestId('play-pause-btn');
    this.timeDisplay = page.getByTestId('time-display');
  }

  #location() {
    const url = new URL(this.page.url());
    return url.origin + url.pathname;
  }

  async verifySelected({ path, title }) {
    await expect.poll(() => this.#location() === ORIGIN + path, {
      message: 'Открыто не то видео',
      intervals: POLL_INTERVALS,
      timeout: TIMEOUT,
    }).toBe(true);
    await expect(this.heading, 'Заголовок видео не совпадает').toHaveText(title, {
      timeout: TIMEOUT,
    });
  }

  async playAndCheck() {
    const startUrl = this.#location();

    // DeoVR рисует плеер на canvas, поэтому ориентируемся на test id, а не на <video>.
    await expect(this.overlay, 'Оверлей плеера не появился').toBeVisible({ timeout: 15_000 });

    await expect(async () => {
      const started = (await this.overlay.getAttribute('data-first-playback')) === 'false';
      if (!started) await expect(this.firstPlay).toBeVisible({ timeout: 1_000 });
    }, 'Нет кнопки первого запуска и автовоспроизведения').toPass({ timeout: 15_000 });

    const alreadyStarted = (await this.overlay.getAttribute('data-first-playback')) === 'false';
    if (!alreadyStarted) {
      await this.firstPlay.click();
    } else if ((await this.playPause.getAttribute('title')) === 'Play') {
      // Воспроизведение уже запускалось, но стоит на паузе: возобновляем.
      await this.overlay.hover();
      await this.playPause.click();
    }
    await expect(this.overlay, 'Воспроизведение не началось').toHaveAttribute(
      'data-first-playback',
      'false',
      { timeout: 15_000 },
    );

    const readTime = async () => parseElapsed(await this.timeDisplay.textContent());

    let last = null;
    await expect.poll(async () => (last = await readTime()) !== null, {
      message: 'Не удалось прочитать время воспроизведения',
      intervals: POLL_INTERVALS,
      timeout: 15_000,
    }).toBe(true);

    let advances = 0;
    let total = 0;
    await expect.poll(async () => {
      const title = await this.playPause.getAttribute('title');
      const current = await readTime();
      if (current === null) return false;
      if (current > last && title === 'Pause') {
        advances += 1;
        total += current - last;
      }
      // Обновляем базу всегда: при сбросе таймера отсчёт идёт заново.
      last = current;
      return title === 'Pause' && advances >= MIN_ADVANCES && total >= MIN_ADVANCE_SEC;
    }, {
      message:
        `Видео не воспроизводится: нужно минимум ${MIN_ADVANCES} отдельных продвижений ` +
        `таймера суммарно на ${MIN_ADVANCE_SEC} с при кнопке «Pause»`,
      intervals: POLL_INTERVALS,
      timeout: TIMEOUT,
    }).toBe(true);

    console.log(`Время воспроизведения выросло на ${total} с (${advances} продвижений)`);
    expect(this.#location(), 'URL изменился во время воспроизведения').toBe(startUrl);
  }
}

module.exports = VideoPage;
