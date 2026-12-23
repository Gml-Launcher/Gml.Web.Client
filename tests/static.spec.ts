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
