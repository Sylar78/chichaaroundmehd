// Complète app.json avec les valeurs qui ne doivent pas être écrites dans le dépôt.
// Les variables viennent de l'environnement EAS (`eas env:create`) pour les builds dans le cloud,
// ou du shell en local.

// Identifiants d'application AdMob d'exemple fournis par Google : ils ne servent que des pubs de test.
// Remplacés par les vrais dès que ADMOB_IOS_APP_ID et ADMOB_ANDROID_APP_ID existent dans EAS.
const ADMOB_APP_TEST_IOS = 'ca-app-pub-3940256099942544~1458002511';
const ADMOB_APP_TEST_ANDROID = 'ca-app-pub-3940256099942544~3347511713';

module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    config: {
      ...config.android?.config,
      // Sans clé Google Maps, la carte reste vide dans les builds Android de production.
      googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY },
    },
  },
  plugins: [
    ...(config.plugins ?? []),
    [
      'react-native-google-mobile-ads',
      {
        iosAppId: process.env.ADMOB_IOS_APP_ID || ADMOB_APP_TEST_IOS,
        androidAppId: process.env.ADMOB_ANDROID_APP_ID || ADMOB_APP_TEST_ANDROID,
        // Rien n'est mesuré avant le consentement : le SDK démarre seulement après l'écran RGPD.
        delayAppMeasurementInit: true,
        // Identifiant SKAdNetwork de Google, recommandé par AdMob pour iOS.
        skAdNetworkItems: ['cstr6suwn9.skadnetwork'],
      },
    ],
  ],
});
