import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, InterstitialAdPluginEvents } from '@capacitor-community/admob';
import config from '../../../admob.config.json';

const nativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
const testMode = config.testMode && import.meta.env.MODE !== 'production';
const adUnitId = testMode ? config.test.interstitialId : config.production.interstitialId;
let initialized = false;
let prepared = false;
let preparing = null;

async function prepareNextInterstitial() {
  if (!nativeAndroid || !initialized || !adUnitId || prepared) return false;
  if (preparing) return preparing;
  preparing = AdMob.prepareInterstitial({ adId: adUnitId, isTesting: testMode })
    .then(() => { prepared = true; return true; })
    .catch((error) => { prepared = false; console.warn('Interstitial tidak berhasil dipreload.', error); return false; })
    .finally(() => { preparing = null; });
  return preparing;
}

async function initializeAdMob() {
  if (!nativeAndroid || !adUnitId || initialized) return;
  try {
    let consent = await AdMob.requestConsentInfo();
    announcePrivacyOptions(consent.privacyOptionsRequirementStatus);
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      consent = await AdMob.showConsentForm();
      announcePrivacyOptions(consent.privacyOptionsRequirementStatus);
    }
    if (!consent.canRequestAds) return;
    await AdMob.initialize();
    initialized = true;
    await prepareNextInterstitial();
  } catch (error) {
    console.warn('AdMob tidak siap; permainan tetap berjalan tanpa iklan.', error);
  }
}

function announcePrivacyOptions(status) {
  globalThis.dispatchEvent(new CustomEvent('juragankos:privacy-options', {
    detail: { required: status === 'REQUIRED' }
  }));
}

async function showPrivacyOptions() {
  if (nativeAndroid && initialized) await AdMob.showPrivacyOptionsForm();
}

async function showMonthlyInterstitial() {
  if (!nativeAndroid || !initialized || !prepared) return;
  prepared = false;

  let finishAd;
  let settled = false;
  const dismissed = new Promise((resolve) => {
    finishAd = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
  });
  const listeners = await Promise.all([
    AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finishAd),
    AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finishAd)
  ]);

  try {
    await AdMob.showInterstitial();
    await Promise.race([dismissed, new Promise((resolve) => setTimeout(resolve, 60_000))]);
  } catch (error) {
    console.warn('Interstitial gagal ditampilkan; permainan dilanjutkan.', error);
  } finally {
    finishAd();
    listeners.forEach((listener) => listener.remove());
    void prepareNextInterstitial();
  }
}

export { initializeAdMob, showMonthlyInterstitial, showPrivacyOptions };
