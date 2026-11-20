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

async function seedFreshDemo(page: Page) {
  await page.addInitScript((challenge) => {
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
          hasCompletedOnboarding: false,
          todayChallenge: challenge,
          todayCompletion: null,
          weekCompletions: [],
          allCompletions: [],
          streak: {
            uid: 'demo-user',
            current: 2,
            longest: 2,
            lastCompletedDate: yesterday,
            totalDays: 2,
            graceDayActive: false,
            updatedAt: now.toISOString(),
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
  }, seededChallenge);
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
