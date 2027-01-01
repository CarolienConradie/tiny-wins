import { expect, test, type Page } from 'playwright/test';

const seededChallenge = {
  id: 'e2e-mindful-minute',
  title: 'Take three slow breaths',
  description: 'Pause for one minute and notice your breath.',
  category: 'mindfulness',
  emoji: '🧘',
  duration: '5 min',
  durationMinutes: 5,
  difficulty: 'easy',
  points: 10,
  tip: 'Relax your shoulders.',
};

interface SeedOptions {
  onboarded?: boolean;
  streak?: Record<string, unknown>;
  history?: Record<string, unknown>[];
}

async function seedFreshDemo(page: Page, options: SeedOptions = {}) {
  await page.addInitScript(
    ({ challenge, options }) => {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
      localStorage.setItem(
        'tinywins-app',
        JSON.stringify({
          state: {
            user: { uid: 'demo-user', email: 'demo@example.com', displayName: 'Alex' },
            profile: {
              uid: 'demo-user',
              email: 'demo@example.com',
              displayName: 'Alex',
              preferredCategories: [],
              createdAt: now.toISOString(),
              totalCompleted: 0,
              totalPoints: 0,
            },
            isAuthenticated: true,
            hasCompletedOnboarding: options.onboarded ?? false,
            todayChallenge: challenge,
            allCompletions: options.history ?? [],
            streak: {
              uid: 'demo-user',
              current: 2,
              longest: 2,
              lastCompletedDate: yesterday,
              totalDays: 2,
              graceDayActive: false,
              updatedAt: now.toISOString(),
              ...options.streak,
            },
            lastPointsAward: null,
            swapUsedDate: null,
            aiCoachingMessage: null,
            aiCoachingDate: null,
            weeklyNarrative: null,
            weeklyNarrativeDate: null,
            activeChapter: null,
            completedChapterIds: [],
            messages: [],
          },
          version: 0,
        }),
      );
    },
    { challenge: seededChallenge, options },
  );
}

test('demo journey goes from onboarding to streak and achievement', async ({ page }) => {
  await seedFreshDemo(page);
  await page.goto('/');

  await expect(page.getByText('One small win a day')).toBeVisible();
  await page.getByRole('button', { name: "Let's set it up →" }).click();
  await expect(page.getByText('What matters most?')).toBeVisible();
  await page.getByRole('checkbox', { name: 'mindfulness' }).click();
  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.getByText('A gentle daily nudge?')).toBeVisible();
  await page.getByRole('button', { name: 'Skip reminder for now' }).click();

  await expect(page.getByRole('heading', { name: "Today's challenge" })).toBeVisible();
  await page.getByRole('button', { name: /Start challenge/ }).click();
  await page.getByRole('button', { name: /I did it/ }).click();

  await expect(page.getByText('Tiny Win!')).toBeVisible();
  await expect(page.getByLabel('3 day streak').last()).toBeVisible();
  await expect(page.getByText('New achievement').first()).toBeVisible();
  await expect(page.getByText('First Step')).toBeVisible();
  await expect(page.getByText('On a Roll')).toBeVisible();
  // 10 for the challenge, 15 for the 3-day milestone, 20 and 15 for the two badges.
  await expect(page.getByText('60', { exact: true }).last()).toBeVisible();

  await page.getByRole('button', { name: 'Skip reflection' }).click();
  await page.getByRole('button', { name: 'Go home' }).click();
  await expect(page.getByLabel('3 day streak').last()).toBeVisible();
  await expect(page.getByRole('link', { name: 'View challenge' })).toBeVisible();
});

test('PWA shell assets are available for offline boot', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.json');

  const manifest = await request.get('/manifest.json');
  expect(manifest.ok()).toBeTruthy();
  expect((await manifest.json()).name).toBe('TinyWins');

  const worker = await request.get('/sw.js');
  expect(worker.ok()).toBeTruthy();
  expect(await worker.text()).toContain('tinywins-shell-');
});

test('profile can export data and sign out on web', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Try the demo/ }).click();
  await page.getByText('Profile', { exact: true }).first().click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export my data' }).click();
  expect((await download).suggestedFilename()).toMatch(/^tinywins-.*\.json$/);

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('Your focus areas')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('Welcome to TinyWins')).toBeVisible();
});

test('a missed day offers the grace day once per streak', async ({ browser }) => {
  const day = new Date();
  day.setDate(day.getDate() - 2);
  const pad = (n: number) => String(n).padStart(2, '0');
  const twoDaysAgo = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
  const open = async (graceDayActive: boolean) => {
    const page = await (await browser.newContext()).newPage();
    await seedFreshDemo(page, {
      onboarded: true,
      streak: {
        current: 5,
        longest: 5,
        totalDays: 5,
        lastCompletedDate: twoDaysAgo,
        graceDayActive,
      },
      history: [
        {
          challengeId: 'h1',
          date: twoDaysAgo,
          completedAt: `${twoDaysAgo}T10:00:00.000Z`,
          pointsEarned: 10,
          bonusPoints: 0,
        },
      ],
    });
    await page.goto('http://127.0.0.1:19006/');
    await expect(page.getByRole('heading', { name: "Today's challenge" })).toBeVisible();
    return page;
  };

  const unused = await open(false);
  await expect(unused.getByText('Using your grace day')).toBeVisible();
  await unused.getByText('Progress', { exact: true }).first().click();
  await expect(unused.getByText('Grace day active')).toBeVisible();

  await unused.getByText('Home', { exact: true }).first().click();
  await unused.getByRole('button', { name: /Start challenge/ }).click();
  await unused.getByRole('button', { name: /I did it/ }).click();
  await unused.getByRole('button', { name: 'Skip reflection' }).click();
  await unused.getByRole('button', { name: 'Go home' }).click();
  await expect(unused.getByLabel('6 day streak').last()).toBeVisible();
  // Going home returns to the open tabs rather than stacking a second copy of them.
  await expect(unused.getByText('Profile', { exact: true })).toHaveCount(1);
  await unused.getByText('Progress', { exact: true }).first().click();
  await expect(unused.getByText('Streak safe · grace day used')).toBeVisible();

  const used = await open(true);
  await expect(used.getByText('Using your grace day')).toHaveCount(0);
  await used.getByText('Progress', { exact: true }).first().click();
  await expect(used.getByText('Streak lost')).toBeVisible();
});
