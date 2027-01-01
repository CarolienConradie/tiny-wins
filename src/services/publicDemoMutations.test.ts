jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly' },
}));

jest.mock(
  './errorReporting',
  () => ({
    initErrorReporting: () => undefined,
    captureError: () => undefined,
    identifyUser: () => undefined,
  }),
  { virtual: true },
);

const original = process.env.EXPO_PUBLIC_DEMO;
const UID = 'demo-user';
const DATE = '2026-01-01';
const message = { id: 'm1', role: 'user' as const, text: 'hello', createdAt: 'now' };

async function loadModules() {
  return {
    auth: await import('./authService'),
    challengeService: await import('./challengeService'),
    challengeEngine: await import('./challengeEngine'),
    preferences: await import('./preferencesService'),
    coach: await import('./coachService'),
    friends: await import('./friendsService'),
    dataExport: await import('./dataExportService'),
    i18n: await import('../i18n'),
    notifications: await import('./notificationService'),
  };
}

type Modules = Awaited<ReturnType<typeof loadModules>>;

const names = [
  'signUp',
  'signIn',
  'signOut',
  'updateUserPreferences',
  'completeChallenge',
  'getOrAssignDailyChallenge',
  'swapDailyChallenge',
  'savePreferences',
  'saveCoachMessage',
  'clearCoachConversation',
  'getOrCreateFriendCode',
  'addFriendByCode',
  'removeFriend',
  'deleteAllUserData',
  'changeLanguage',
  'requestNotificationPermission',
  'scheduleDailyReminder',
  'cancelNotifications',
  'initNotificationsOnLaunch',
] as const;

type Name = (typeof names)[number];

let modules: Modules;

beforeAll(async () => {
  process.env.EXPO_PUBLIC_DEMO = 'true';
  jest.resetModules();
  modules = await loadModules();
});

afterAll(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_DEMO;
  else process.env.EXPO_PUBLIC_DEMO = original;
});

function attempt(name: Name): unknown {
  switch (name) {
    case 'signUp':
      return modules.auth.signUp('a@b.c', 'pw', 'A');
    case 'signIn':
      return modules.auth.signIn('a@b.c', 'pw');
    case 'signOut':
      return modules.auth.signOut();
    case 'updateUserPreferences':
      return modules.auth.updateUserPreferences(UID, ['mindfulness'] as never);
    case 'completeChallenge':
      return modules.challengeService.completeChallenge(UID, 'h1');
    case 'getOrAssignDailyChallenge':
      return modules.challengeEngine.getOrAssignDailyChallenge(UID, DATE, null as never);
    case 'swapDailyChallenge':
      return modules.challengeEngine.swapDailyChallenge(
        UID,
        DATE,
        null as never,
        null as never,
        'h1',
      );
    case 'savePreferences':
      return modules.preferences.savePreferences(UID, ['mindfulness'] as never);
    case 'saveCoachMessage':
      return modules.coach.saveCoachMessage(UID, message);
    case 'clearCoachConversation':
      return modules.coach.clearCoachConversation(UID);
    case 'getOrCreateFriendCode':
      return modules.friends.getOrCreateFriendCode(UID);
    case 'addFriendByCode':
      return modules.friends.addFriendByCode(UID, 'Alex', 'ABC123');
    case 'removeFriend':
      return modules.friends.removeFriend(UID, 'friend-uid');
    case 'deleteAllUserData':
      return modules.dataExport.deleteAllUserData(UID);
    case 'changeLanguage':
      return modules.i18n.changeLanguage('af' as never);
    case 'requestNotificationPermission':
      return modules.notifications.requestNotificationPermission();
    case 'scheduleDailyReminder':
      return modules.notifications.scheduleDailyReminder(9);
    case 'cancelNotifications':
      return modules.notifications.cancelNotifications();
    case 'initNotificationsOnLaunch':
      return modules.notifications.initNotificationsOnLaunch();
  }
}

describe.each(names)('%s', (name) => {
  it('is refused in the public demo', async () => {
    await expect(Promise.resolve().then(() => attempt(name))).rejects.toThrow(
      /Public demo is read-only/,
    );
  });
});
