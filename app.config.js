// Keep Metro, native builds and other web hosts at their default paths.
module.exports = ({ config }) => {
  if (process.env.FITLIFE_VARIANT === 'development') {
    const id = 'com.admoujta.fitlife.dev';
    return {
      ...config,
      name: 'FitLife Dev',
      scheme: 'fitlife-dev',
      android: { ...config.android, package: id },
      ios: {
        ...config.ios,
        bundleIdentifier: id,
        infoPlist: {
          ...config.ios?.infoPlist,
          NSLocalNetworkUsageDescription: 'Connectez FitLife à votre serveur local de développement.',
        },
      },
    };
  }
  if (process.env.FITLIFE_PAGES !== '1') return config;

  return {
    ...config,
    experiments: { ...config.experiments, baseUrl: '/fitlife-fitness-nutrition' },
    web: { ...config.web, output: 'static' },
  };
};
