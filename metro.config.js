const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// In development Expo bundles every .env* file but can only parse the standard names.
// Others, such as .env.demo.local, would be read as JavaScript and break `npm run web`.
const unsupportedEnvFile =
  /[\\/]\.env\.(?!(?:local|(?:development|production)(?:\.local)?)$)[^\\/]+$/;

config.resolver.blockList = [config.resolver.blockList ?? []].flat().concat(unsupportedEnvFile);

module.exports = config;
