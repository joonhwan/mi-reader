type Options = { times: number; delay?: number };

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

/** Wait, then try again. The delay doubles every time. */
export async function retry<T>(task: () => Promise<T>, options: Options) {
  const { times, delay = 1000 } = options;
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      // Out of attempts: rethrow the last error.
      if (attempt >= times) throw error;
      await sleep(delay * 2 ** (attempt - 1));
    }
  }
}
