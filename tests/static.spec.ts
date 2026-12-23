import { test, expect } from '@playwright/test';

function session(expiresIn = 3600) {
  const payload = { sub: '1', exp: Math.floor(Date.now() / 1000) + expiresIn };
  return {
    data: {
      accessToken: 'test.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.test',
      expiresIn,
    },
  };
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  page.on('request', (request) =>
    expect(request.url()).not.toMatch(/market\.recloud|oauth\.recloud/),
  );
  await page.route('**/ws/**', (route) => route.fulfill({ status: 503 }));
  await page.route('**/api/v1/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/refresh')) return route.fulfill({ status: 401 });
    if (path.endsWith('/signin')) return route.fulfill({ json: session() });
    if (path.endsWith('/plugins/script/0')) return route.fulfill({ status: 404 });
    const data = path.endsWith('/notifications')
      ? { notifications: [], amount: 0 }
      : path.endsWith('/version')
        ? { version: 'test', commit: 'unknown' }
        : [];
    return route.fulfill({ json: { data } });
  });
});

test('protected links, guest login plugin, sign-in and logout', async ({ page }) => {
  await page.route('**/plugins/script/0', (route) =>
    route.fulfill({
      body: '() => React.createElement("span", null, window.GmlContext.getApiBaseUrl())',
    }),
  );
  await page.goto('/dashboard/settings');
  await expect(page).toHaveURL(/auth\/signin$/);
  await expect(page.getByText(new URL(page.url()).origin)).toBeVisible();
  await page.locator('[name=login]').fill('user');
  await page.locator('[name=password]').fill('password');
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('heading', { name: 'Профили' })).toBeVisible();
  await expect(page.getByText(/Маркетплейс|Перейти на Pro/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Открыть меню пользователя' }).click();
  await page.getByText('Выход').click();
  await expect(page).toHaveURL(/auth\/signin$/);
});

test('refresh an expired session and keep the profile URL and history', async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: 'accessToken', value: session(-100).data.accessToken, url: baseURL! },
  ]);
  let refreshes = 0;
  await page.route('**/users/refresh', (route) => {
    refreshes++;
    return route.fulfill({ json: session() });
  });
  const name = 'Мир 1.20';
  await page.route('**/profiles/details', (route) => {
    expect(route.request().postDataJSON().ProfileName).toBe(name);
    return route.fulfill({
      json: {
        data: {
          profileName: name,
          displayName: name,
          isEnabled: true,
          loader: 0,
          state: 0,
          files: [],
          usersWhiteList: [],
          whiteListFiles: [],
          whiteListFolders: [],
        },
      },
    });
  });
  await page.goto('/dashboard/profile/' + encodeURIComponent(name) + '?tab=files');
  await expect(page.getByRole('tab', { name: 'Файлы' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Основные' }).click();
  await expect(page).toHaveURL(/tab=main$/);
  await page.goBack();
  await expect(page.getByRole('tab', { name: 'Файлы' })).toHaveAttribute('aria-selected', 'true');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Файлы' })).toBeVisible();
  expect(refreshes).toBe(1);
  await page.getByRole('button', { name: 'Оформление' }).click();
  await page
    .locator('input[type=file]')
    .first()
    .setInputFiles({
      name: 'icon.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    });
  const upload = page.waitForRequest(
    (req) => req.method() === 'PUT' && req.url().endsWith('/profiles'),
  );
  await page.getByRole('dialog').getByRole('button', { name: 'Сохранить' }).click();
  expect((await upload).postDataBuffer()?.toString()).toContain('filename="icon.png"');
});

test('mobile setup and sign-in without plugins', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mnt');
  await page.getByRole('button', { name: 'Продолжить' }).click();
  await expect(page).toHaveURL(/mnt\/setup$/);
  await page.goto('/auth/signup');
  await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('dashboard navigation, themes and notification hub', async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: 'accessToken', value: session().data.accessToken, url: baseURL! },
  ]);
  await page.route('**/ws/notifications/negotiate**', (route) =>
    route.fulfill({
      json: {
        connectionId: 'notifications',
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text'] }],
      },
    }),
  );
  await page.routeWebSocket(/\/ws\/notifications\?/, (socket) => {
    socket.onMessage((message) => {
      if (String(message).includes('"protocol"')) {
        socket.send('{}\x1e');
        socket.send(
          JSON.stringify({
            type: 1,
            target: 'Notifications',
            arguments: [
              {
                message: 'Test notification',
                date: new Date().toISOString(),
                details: null,
                type: 1,
              },
            ],
          }) + '\x1e',
        );
      }
    });
  });
  await page.goto('/');
  await expect(page.getByText('Test notification')).toBeVisible();
  await page.getByRole('link', { name: 'Интеграции' }).click();
  await expect(page.getByRole('heading', { name: 'Интеграции' })).toBeVisible();
  await expect(page).toHaveTitle('Интеграции');
  for (const [label, theme] of [
    ['Светлая тема', 'light'],
    ['Темная тема', 'dark'],
  ]) {
    await page.getByRole('button', { name: 'Сменить тему' }).click();
    await page.getByRole('menuitem', { name: label, exact: true }).click();
    await expect(page.locator('html')).toHaveClass(theme);
  }
});

test('parallel 401 responses share a single refresh', async ({ page, context, baseURL }) => {
  const token = session(900).data.accessToken;
  await context.addCookies([{ name: 'accessToken', value: token, url: baseURL! }]);
  let refreshes = 0;
  await page.route('**/users/refresh', (route) => {
    refreshes++;
    return route.fulfill({ json: session() });
  });
  await page.route(/\/api\/v1\/(profiles|notifications|system\/version)$/, (route) => {
    if (route.request().headers().authorization === 'Bearer ' + token)
      return route.fulfill({ status: 401 });
    return route.fallback();
  });
  await page.goto('/dashboard/profiles');
  await expect(page.getByText('test', { exact: true })).toBeVisible();
  expect(refreshes).toBe(1);
});

test('removed routes render the missing page', async ({ page }) => {
  await page.goto('/dashboard/marketplace/callback');
  await expect(page.getByText('Страница не найдена.', { exact: false })).toBeVisible();
});

test.describe('launcher build requirements', () => {
  const endpoint = '**/api/v1/launcher/build-requirements';
  const accepted = 'gml:launcher-build-warning:accepted';
  const gib = 1024 ** 3;
  const thresholds = {
    cpuCores: 2,
    totalMemoryBytes: null,
    availableMemoryBytes: 3.5 * gib,
    freeDiskBytes: 8 * gib,
    nugetFreeDiskBytes: null,
  };
  const low = {
    shouldWarn: true,
    metrics: {
      ...thresholds,
      totalMemoryBytes: 2 * gib,
      cpuCores: 1.5,
      availableMemoryBytes: null,
    },
    thresholds,
    reasons: ['cpuCores'],
  };

  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([
      { name: 'accessToken', value: session().data.accessToken, url: baseURL! },
    ]);
  });

  test('shows deficits hidden by rounding and incomplete memory readings', async ({ page }) => {
    const metrics = {
      ...thresholds,
      cpuCores: 1.999,
      availableMemoryBytes: 3.5 * gib - 1,
      freeDiskBytes: 8 * gib - 1,
      nugetFreeDiskBytes: 5 * gib - 1,
    };
    const reasons = ['cpuCores', 'availableMemoryBytes', 'freeDiskBytes', 'nugetFreeDiskBytes'];
    await page.route(endpoint, (route) =>
      route.fulfill({
        json: {
          data: {
            ...low,
            metrics,
            thresholds: { ...thresholds, nugetFreeDiskBytes: 5 * gib },
            reasons,
          },
        },
      }),
    );
    await page.goto('/dashboard/integrations');
    const open = page.getByRole('button', { name: 'Собрать лаунчер' });
    await open.click();
    const warning = page.getByRole('dialog');
    for (const value of ['< 2 vCPU', '< 3,5 ГиБ', '< 8 ГиБ', '< 5 ГиБ']) {
      await expect(warning.getByRole('cell', { name: value })).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(warning).toBeHidden();
    Object.assign(metrics, { availableMemoryBytes: gib, availableMemoryIsUpperBound: true });
    await open.click();
    await expect(warning.getByRole('cell', { name: '≤ 1 ГиБ' })).toBeVisible();
  });

  test('cancel resets the countdown, only manual acceptance persists', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.install();
    let calls = 0;
    await page.route(endpoint, (route) => {
      calls++;
      expect(route.request().headers().authorization).toMatch(/^Bearer /);
      return route.fulfill({ json: { data: low } });
    });
    await page.goto('/dashboard/integrations');
    const open = page.getByRole('button', { name: 'Собрать лаунчер' });
    const warning = page.getByRole('dialog', { name: 'Недостаточно ресурсов для сборки лаунчера' });
    const next = warning.getByRole('button', { name: /Продолжить/ });
    const download = page.getByRole('tab', { name: /Скачивание/ });
    await open.click();
    await expect(warning).toBeVisible();
    await expect(download).toHaveCount(0);
    await expect(warning.getByText('Всего ОЗУ')).toHaveCount(0);
    const guide = warning.getByRole('link', { name: 'собрать лаунчер вручную' });
    const guideUrl = 'https://wiki.recloud.tech/docs/launcher/build/from-source/';
    await page.context().route(guideUrl, (route) => route.fulfill({ body: 'GML Wiki' }));
    const [guideTab] = await Promise.all([page.waitForEvent('popup'), guide.click()]);
    await expect(guideTab).toHaveURL(guideUrl);
    await guideTab.close();
    await expect(page).toHaveURL(/\/dashboard\/integrations$/);
    await expect(warning).toBeVisible();
    await expect(warning.getByText('Доступно ОЗУ')).toHaveCount(0);
    await expect(warning.getByText(/1,5 vCPU/)).toContainText('Недостаточно');
    await expect(warning.getByText('Достаточно', { exact: true }).first()).toBeAttached();
    expect(await warning.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.clock.runFor(4000);
    await expect(next).toBeDisabled();
    await page.keyboard.press('Escape');
    await open.click();
    await expect(next).toHaveText('Продолжить (8 с)');
    await warning.getByRole('button', { name: 'Закрыть' }).click();
    await open.click();
    await expect(next).toBeDisabled();
    await page.clock.runFor(8100);
    await expect(next).toBeEnabled();
    await expect(download).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), accepted)).toBeNull();
    await next.click();
    await expect(download).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate((key) => localStorage.getItem(key), accepted)).toBe('true');
    await page.reload();
    await open.click();
    await expect(download).toHaveAttribute('aria-selected', 'true');
    expect(calls).toBe(3);
  });

  test('sufficient resources and API failure both allow entry without persistence', async ({
    page,
  }) => {
    let calls = 0;
    await page.route(endpoint, (route) => {
      calls++;
      if (calls === 2) return route.fulfill({ status: 503 });
      return route.fulfill({
        json: { data: { shouldWarn: false, metrics: thresholds, thresholds, reasons: [] } },
      });
    });
    await page.goto('/dashboard/integrations');
    const open = page.getByRole('button', { name: 'Собрать лаунчер' });
    const download = page.getByRole('tab', { name: /Скачивание/ });
    await open.click();
    await expect(download).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await open.click();
    await expect(page.getByText('Не удалось проверить ресурсы сервера.')).toBeVisible();
    await expect(download).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate((key) => localStorage.getItem(key), accepted)).toBeNull();
    expect(calls).toBe(2);
  });
});
