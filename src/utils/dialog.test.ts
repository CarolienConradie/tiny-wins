const mockAlert = jest.fn();
const mockPlatform = { OS: 'ios' };
jest.mock('react-native', () => ({ Alert: { alert: mockAlert }, Platform: mockPlatform }));

import { confirm, showMessage } from './dialog';

const options = { title: 'Sign out', message: 'Sure?', confirmLabel: 'Sign out' };
const webWindow = { alert: jest.fn(), confirm: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  mockPlatform.OS = 'ios';
  (globalThis as { window?: unknown }).window = webWindow;
});

afterAll(() => {
  delete (globalThis as { window?: unknown }).window;
});

describe('dialog', () => {
  it('uses the browser on web, where Alert.alert does nothing', async () => {
    mockPlatform.OS = 'web';
    webWindow.confirm.mockReturnValueOnce(true).mockReturnValueOnce(false);

    showMessage('Login failed', 'Check your password');
    expect(webWindow.alert).toHaveBeenCalledWith('Login failed\n\nCheck your password');
    await expect(confirm(options)).resolves.toBe(true);
    await expect(confirm(options)).resolves.toBe(false);
    expect(mockAlert).not.toHaveBeenCalled();
  });

  it('resolves with the button pressed on native', async () => {
    mockAlert.mockImplementationOnce((_t, _m, buttons) => buttons[1].onPress());
    await expect(confirm(options)).resolves.toBe(true);
    mockAlert.mockImplementationOnce((_t, _m, buttons) => buttons[0].onPress());
    await expect(confirm(options)).resolves.toBe(false);
  });
});
