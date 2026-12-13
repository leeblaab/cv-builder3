export interface SerialTaskQueue {
  enqueue<T>(task: () => Promise<T>): Promise<T>;
}

/**
 * Runs asynchronous writes in submission order. A failed write does not poison
 * the queue, so later saves can still complete.
 */
export function createSerialTaskQueue(): SerialTaskQueue {
  let tail: Promise<unknown> = Promise.resolve();

  return {
    enqueue<T>(task: () => Promise<T>): Promise<T> {
      const result = tail.then(task);
      tail = result.catch(() => undefined);
      return result;
    },
  };
}
