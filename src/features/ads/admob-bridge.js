const isNativeAndroid = globalThis.Capacitor?.isNativePlatform?.()
  && globalThis.Capacitor?.getPlatform?.() === 'android';
let nativeBridgePromise = null;

if (isNativeAndroid) {
  nativeBridgePromise = import('./admob-native.js')
    .then(async (native) => {
      await native.initializeAdMob();
      return native;
    })
    .catch((error) => {
      console.warn('AdMob tidak siap; permainan tetap berjalan tanpa iklan.', error);
      return null;
    });
}

globalThis.JKAdMob = {
  async showMonthlyInterstitial() {
    const native = await nativeBridgePromise;
    if (native) await native.showMonthlyInterstitial();
  },
  async showPrivacyOptions() {
    const native = await nativeBridgePromise;
    if (native) await native.showPrivacyOptions();
  }
};
