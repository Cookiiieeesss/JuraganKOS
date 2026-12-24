const completedTransitions = new Set();
const runningTransitions = new Map();

export function runMonthlyTransitionOnce(key, { showAd, onComplete }) {
  if (completedTransitions.has(key)) return Promise.resolve(false);
  if (runningTransitions.has(key)) return runningTransitions.get(key);

  const transition = (async () => {
    completedTransitions.add(key);
    try {
      await showAd?.();
    } catch (error) {
      console.warn('Iklan bulanan dilewati karena tidak tersedia.', error);
    } finally {
      try {
        await onComplete?.();
      } finally {
        runningTransitions.delete(key);
      }
    }
    return true;
  })();

  runningTransitions.set(key, transition);
  return transition;
}

globalThis.JKMonthlyTransition = { runOnce: runMonthlyTransitionOnce };
