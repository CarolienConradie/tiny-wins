import { Alert, Platform } from 'react-native';

/**
 * Messages and confirmations that work on every platform.
 *
 * react-native-web ships `Alert.alert` as an empty function, so calling it
 * directly shows nothing on web and any action behind its buttons never runs.
 */

const webText = (title: string, message?: string): string =>
  message ? `${title}\n\n${message}` : title;

export const showMessage = (title: string, message?: string): void => {
  if (Platform.OS === 'web') {
    window.alert(webText(title, message));
    return;
  }
  Alert.alert(title, message);
};

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}

/** Resolves true only when the user chooses the confirm action. */
export const confirm = ({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
}: ConfirmOptions): Promise<boolean> => {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(webText(title, message)));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { onDismiss: () => resolve(false) },
    );
  });
};
