const { test } = require('@playwright/test');
const LoginPage = require('../pages/LoginPage');
const LikedPage = require('../pages/LikedPage');
const VideoPage = require('../pages/VideoPage');

test.describe('Понравившиеся видео', () => {
  test('Вход, открытие понравившегося видео и воспроизведение', async ({ page }) => {
    test.setTimeout(210_000);

    await test.step('Авторизация пользователя', async () => {
      await new LoginPage(page).signIn();
    });

    const liked = new LikedPage(page);

    await test.step('Открытие страницы «Понравившиеся»', async () => {
      await liked.open();
    });

    let selected;
    await test.step('Выбор видео (DEOVR_VIDEO_PATH или первое в списке)', async () => {
      selected = await liked.openVideo();
    });

    const video = new VideoPage(page);

    await test.step('Проверка, что открыто выбранное видео', async () => {
      await video.verifySelected(selected);
    });

    await test.step('Запуск воспроизведения и проверка', async () => {
      await video.playAndCheck();
    });
  });
});
