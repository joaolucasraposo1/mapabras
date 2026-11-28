// A chave do Google Maps vem da variável de ambiente GOOGLE_MAPS_API_KEY
// (no GitHub, de um "secret"). Ela nunca fica escrita no código.
module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_API_KEY || '';
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      ['react-native-maps', key ? { iosGoogleMapsApiKey: key } : {}],
    ],
    extra: { ...(config.extra || {}), temGoogleMaps: Boolean(key) },
  };
};
