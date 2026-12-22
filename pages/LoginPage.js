const { expect } = require('@playwright/test');

const ORIGIN = 'https://deovr.com';
const MANUAL_SIGN_IN_TIMEOUT = 120_000;

class LoginPage {
  constructor(page) {
    this.page = page;
    this.signInButtons = page.getByRole('button', { name: 'Sign In', exact: true });
    // Кнопка Sign In в шапке сайта
    this.headerSignInButton = page
      .locator('button[data-qa="sign-in-button"]')
      .filter({ has: page.locator('span.button-content', { hasText: /^\s*Sign In\s*$/ }) });
    this.form = page
      .locator('form')
      .filter({ has: page.locator('input[name="username"]') })
      .filter({ has: page.locator('input[name="password"]') })
      .filter({ has: page.locator('button[type="submit"]') });
    this.email = this.form.locator('input[name="username"]');
    this.password = this.form.locator('input[name="password"]');
    this.submit = this.form.locator('button[type="submit"]');
    // Аватар пользователя в шапке — появляется только после успешного входа.
    // Классы и id генерируются при сборке, поэтому якоримся на data-im-component.
    this.avatar = page.locator('button[data-im-component="avatar"]').filter({ visible: true }).first();
  }

  async openForm() {
    // Раньше вход открывался через страницу подписок:
    // await this.page.goto('/subscriptions', { waitUntil: 'domcontentloaded' });
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });

    // До гидратации клик может не сработать, поэтому повторяем его, пока форма не появится.
    await expect(async () => {
      if (!(await this.form.first().isVisible())) {
        // await this.signInButtons.locator('visible=true').last().click({ timeout: 2_000 });
        await this.headerSignInButton.locator('visible=true').first().click({ timeout: 2_000 });
      }
      await expect(this.form.first()).toBeVisible({ timeout: 2_000 });
    }, 'Форма входа не появилась').toPass({ timeout: 30_000 });

    return { form: this.form, email: this.email, password: this.password, submit: this.submit };
  }

  async signIn() {
    const user = process.env.DEOVR_USER;
    const pass = process.env.DEOVR_PASSWORD;
    const manual = !user && !pass;

    if (!manual && (!user || !pass)) {
      throw new Error('Задайте обе переменные DEOVR_USER и DEOVR_PASSWORD или ни одной.');
    }

    await this.openForm();

    if (manual) {
      await this.#waitSignedIn(MANUAL_SIGN_IN_TIMEOUT, 'Ручной вход не выполнен за 120 с.');
      return;
    }

    if (new URL(this.page.url()).origin !== ORIGIN) {
      throw new Error(`Ввод учётных данных разрешён только на ${ORIGIN}.`);
    }

    try {
      await this.email.fill(user);
      await this.password.fill(pass);
    } catch {
      // Исходную ошибку не пробрасываем: она может содержать введённые данные.
      throw new Error('Не удалось заполнить форму входа.');
    }
    await this.submit.click();
    await this.#waitSignedIn(30_000, 'Вход не выполнен: форма или кнопка Sign In остались на странице.');
  }

  async #waitSignedIn(timeout, message) {
    // Сначала ждём явный признак входа — аватар в шапке.
    try {
      await this.avatar.waitFor({ state: 'visible', timeout });
    } catch {
      // Текст формы (без значений полей) помогает понять причину: неверный пароль, капча и т.п.
      const formText = (await this.form.first().isVisible())
        ? ((await this.form.first().innerText()) || '').replace(/\s+/g, ' ').trim()
        : '';
      throw new Error(
        `${message} Аватар пользователя не появился.` + (formText ? ` Текст формы: «${formText}»` : ''),
      );
    }
    await expect(this.form, message).toBeHidden({ timeout });
    await expect(this.signInButtons.locator('visible=true'), message).toHaveCount(0, { timeout });
  }
}

module.exports = LoginPage;
