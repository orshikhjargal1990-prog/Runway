const appJson = require('./app.json');

const googleMapsApiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

module.exports = {
  expo: {
    ...appJson.expo,
    plugins: [...(appJson.expo.plugins || []), 'expo-video'],
    ios: {
      ...appJson.expo.ios,
      config: {
        ...appJson.expo.ios?.config,
        ...(googleMapsApiKey ? { googleMapsApiKey } : {}),
        usesNonExemptEncryption: false
      }
    },
    android: {
      ...appJson.expo.android,
      config: googleMapsApiKey
        ? {
            ...appJson.expo.android?.config,
            googleMaps: { apiKey: googleMapsApiKey }
          }
        : appJson.expo.android?.config
    },
    extra: {
      ...appJson.expo.extra,
      googleMapsApiKeyConfigured: Boolean(googleMapsApiKey),
      eas: {
        ...appJson.expo.extra?.eas,
        projectId: 'ba37480b-0393-47d4-992a-43200b52a716'
      }
    }
  }
};
