import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from 'playwright/test';

async function expectNoAxeViolations(page: Page, screen: string) {
  await page.waitForTimeout(600);

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const details = results.violations
    .map(
      (violation) =>
        `${violation.id}: ${violation.help}\n${violation.nodes
          .map(
            (node) => `${node.target.join(' ')}\n${node.failureSummary ?? ''}\n${node.html ?? ''}`,
          )
          .join('\n')}`,
    )
    .join('\n\n');

  expect(details, `${screen} accessibility violations`).toBe('');
}

test('main web screens have no WCAG A/AA axe violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Welcome to TinyWins')).toBeVisible();
  await expectNoAxeViolations(page, 'Login');

  await page.getByRole('button', { name: /Try the demo/ }).click();
  await expect(page.getByText("Today's challenge").first()).toBeVisible();
  await expectNoAxeViolations(page, 'Home');

  await page.getByRole('button', { name: /Start challenge/ }).click();
  await expect(page.getByRole('button', { name: /I did it/ })).toBeVisible();
  await expectNoAxeViolations(page, 'Daily Challenge');

  await page.getByPlaceholder('Write something…').fill('Playwright axe run');
  await page.getByRole('button', { name: /I did it/ }).click();
  await expect(page.getByText('Tiny Win!')).toBeVisible();
  await expectNoAxeViolations(page, 'Completed Challenge');

  await page.getByRole('button', { name: 'Skip reflection' }).click();
  await page.getByRole('button', { name: 'Go home' }).click();

  const profileTab = page.getByRole('tab', { name: 'Profile' });
  if (await profileTab.count()) {
    await profileTab.click();
  } else {
    await page.getByText('Profile', { exact: true }).first().click();
  }
  await expect(page.getByText('Your focus areas')).toBeVisible();
  await expectNoAxeViolations(page, 'Profile');

  await page.getByRole('button', { name: /Talk through habits/ }).click();
  await expect(page.getByPlaceholder('Ask your coach...')).toBeVisible();
  await expectNoAxeViolations(page, 'Coach');
});
