/**
 * Adds French and Arabic to the phone's own list of app languages, only in builds that turn them on
 * with EXPO_PUBLIC_INTERFACE_LANGUAGES. Without it, this returns app.json unchanged, so the App Store
 * page doesn't list a language that isn't released.
 */
const LANGUAGES = ['fr', 'ar'];

module.exports = ({ config }) => {
  const wanted = (process.env.EXPO_PUBLIC_INTERFACE_LANGUAGES ?? '').split(',').map((code) => code.trim());
  const languages = LANGUAGES.filter((code) => wanted.includes(code));
  if (languages.length === 0) return config;

  const supported = ['en', ...languages];
  return {
    ...config,
    locales: Object.fromEntries(languages.map((code) => [code, `./locales/${code}.json`])),
    ios: { ...config.ios, infoPlist: { ...config.ios.infoPlist, CFBundleAllowMixedLocalizations: true } },
    plugins: [...config.plugins, ['expo-localization', { supportedLocales: { ios: supported, android: supported } }]],
  };
};
