import { expect, test } from 'playwright/test';

test('public demo auto-enters, stays read-only, and makes no external requests', async ({
  page,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      external.push(request.url());
    }
  });

  await page.goto('/');

  await expect(
    page.getByText('Public demo — seeded data only. Nothing you do is saved.'),
  ).toBeVisible();
  await expect(page.getByText('Welcome to TinyWins')).toHaveCount(0);
  await expect(page.getByLabel('12 day streak').last()).toBeVisible();
  await expect(page.getByText('460')).toBeVisible();

  await page.getByRole('button', { name: 'Start challenge →' }).click();
  await expect(page.getByRole('heading', { name: "Today's challenge" }).last()).toBeVisible();
  await expect(page.getByRole('button', { name: "Swap today's challenge" })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /I did it/ })).toHaveCount(0);

  await page.getByRole('link', { name: 'Home, back' }).click();
  await page.getByRole('tab', { name: /Progress$/ }).click();
  await expect(page.getByText('First Step')).toBeVisible();

  await page.getByRole('tab', { name: /Profile$/ }).click();
  await expect(page.getByRole('button', { name: 'Delete account' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0);
  await expect(page.getByText('Friends', { exact: true })).toHaveCount(0);

  expect(external).toEqual([]);
});
