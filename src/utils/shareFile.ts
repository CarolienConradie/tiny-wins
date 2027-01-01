import { Platform, Share } from 'react-native';

/** Hands the user a text file: a download on web, the share sheet on a phone. */
export const shareTextFile = async (filename: string, contents: string): Promise<void> => {
  if (Platform.OS !== 'web') {
    await Share.share({ title: filename, message: contents });
    return;
  }
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Safari reads the file after click() returns, so release it a little later.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
