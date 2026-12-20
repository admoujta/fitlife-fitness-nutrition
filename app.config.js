// Keep Metro, native builds and other web hosts at their default paths.
module.exports = ({ config }) => {
  if (process.env.FITLIFE_PAGES !== '1') return config;

  return {
    ...config,
    experiments: { ...config.experiments, baseUrl: '/fitlife-fitness-nutrition' },
    web: { ...config.web, output: 'static' },
  };
};
