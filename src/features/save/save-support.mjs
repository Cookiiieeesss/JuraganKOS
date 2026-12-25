export function createSerialOperationQueue() {
  let pending = Promise.resolve();
  return (operation) => {
    const result = pending.then(operation);
    pending = result.catch(() => undefined);
    return result;
  };
}
