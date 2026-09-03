import { Platform } from 'react-native';

/**
 * Whether Animated should use the native driver.
 *
 * On native (`ios` / `android`) this is `true` — animations run off the JS
 * thread. On `web` it's `false`: react-native-web has no native animated
 * module, and passing `true` produces the noisy
 *   "useNativeDriver is not supported because the native animated module
 *    is missing. Falling back to JS-based animation."
 * warning on every mount. This flag is that decision made once.
 */
export const USE_NATIVE_DRIVER: boolean = Platform.OS !== 'web';
