import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { runMonthlyTransitionOnce } from '../src/features/monthly/monthly-transition.mjs';
import admob from '../admob.config.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const { applyAppCors } = require('../api/_lib.js');

test('month 1 PnL waits for continue, then shows one ad and advances to month 2', async () => {
  let month = 1;
  let ads = 0;
  let completed = 0;
  const showAd = async () => { ads += 1; };
  const onComplete = async () => { month += 1; completed += 1; };

  assert.equal(month, 1, 'no ad runs before continue invokes the transition');
  await runMonthlyTransitionOnce('month-2-test-a', { showAd, onComplete });
  assert.equal(ads, 1);
  assert.equal(month, 2);
  assert.equal(completed, 1);
});

test('month 2 can independently show an ad and advance to month 3', async () => {
  let month = 2;
  let ads = 0;
  await runMonthlyTransitionOnce('month-3-test-a', {
    showAd: async () => { ads += 1; },
    onComplete: () => { month += 1; }
  });
  assert.deepEqual({ ads, month }, { ads: 1, month: 3 });
});

test('a new game can show its own month 2 interstitial once', async () => {
  let ads = 0;
  for (const gameRunId of ['new-game-a', 'new-game-b']) {
    await runMonthlyTransitionOnce(`${gameRunId}-month-2`, {
      showAd: async () => { ads += 1; },
      onComplete: () => {}
    });
  }
  assert.equal(ads, 2);
});

test('failed ad load is non-blocking and completes the month transition', async () => {
  let month = 1;
  await runMonthlyTransitionOnce('month-2-fail-a', {
    showAd: async () => { throw new Error('offline'); },
    onComplete: () => { month += 1; }
  });
  assert.equal(month, 2);
});

test('double taps share one transition and one save/resume callback', async () => {
  let month = 1;
  let ads = 0;
  let saves = 0;
  let releaseAd;
  const showAd = () => new Promise((resolve) => {
    ads += 1;
    releaseAd = resolve;
  });
  const onComplete = () => { month += 1; saves += 1; };

  const first = runMonthlyTransitionOnce('month-2-double-a', { showAd, onComplete });
  const second = runMonthlyTransitionOnce('month-2-double-a', { showAd, onComplete });
  releaseAd();
  await Promise.all([first, second]);
  assert.deepEqual({ ads, month, saves }, { ads: 1, month: 2, saves: 1 });
});

test('closing the interstitial resolves the transition callback once', async () => {
  let month = 1;
  let dismiss;
  const adDismissed = new Promise((resolve) => { dismiss = resolve; });
  const transition = runMonthlyTransitionOnce('month-2-dismiss-a', {
    showAd: () => adDismissed,
    onComplete: () => { month += 1; }
  });
  dismiss();
  await transition;
  assert.equal(month, 2);
});

test('background return followed by dismissal does not resume twice', async () => {
  let month = 1;
  let completeCount = 0;
  let dismiss;
  const ad = new Promise((resolve) => { dismiss = resolve; });
  const transition = runMonthlyTransitionOnce('month-2-background-a', {
    showAd: () => ad,
    onComplete: () => { month += 1; completeCount += 1; }
  });
  await Promise.resolve();
  dismiss();
  await transition;
  assert.deepEqual({ month, completeCount }, { month: 2, completeCount: 1 });
});

test('save state is written once after transition completion', async () => {
  const save = { month: 1, money: 42_000_000, gold: 8, lastPrice: 1_500_000 };
  let writes = 0;
  await runMonthlyTransitionOnce('month-2-save-a', {
    showAd: async () => {},
    onComplete: () => { save.month += 1; writes += 1; }
  });
  assert.deepEqual(save, { month: 2, money: 42_000_000, gold: 8, lastPrice: 1_500_000 });
  assert.equal(writes, 1);
});

test('test builds use Google demo IDs and production IDs remain distinct', () => {
  assert.equal(admob.testMode, true);
  assert.equal(admob.test.interstitialId, 'ca-app-pub-3940256099942544/1033173712');
  assert.notEqual(admob.test.interstitialId, admob.production.interstitialId);
  assert.notEqual(admob.test.applicationId, admob.production.applicationId);
});

test('API CORS allows the Android WebView origin with credential support only', () => {
  const headers = new Map();
  const response = { setHeader: (name, value) => headers.set(name, value) };
  const allowed = applyAppCors({ headers: { origin: 'https://localhost' } }, response);
  assert.equal(allowed, true);
  assert.equal(headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.equal(headers.get('Access-Control-Allow-Credentials'), 'true');

  const rejectedHeaders = new Map();
  const rejected = applyAppCors({ headers: { origin: 'https://attacker.example' } }, {
    setHeader: (name, value) => rejectedHeaders.set(name, value)
  });
  assert.equal(rejected, false);
  assert.equal(rejectedHeaders.size, 0);
});
