type Options = { times: number; delay?: number };

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

/** 잠깐 쉬었다가 다시 시도한다. 쉬는 시간은 매번 두 배로 늘린다. */
export async function retry<T>(task: () => Promise<T>, options: Options) {
  const { times, delay = 1000 } = options;
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      // 마지막까지 실패하면 그 오류를 던진다.
      if (attempt >= times) throw error;
      await sleep(delay * 2 ** (attempt - 1));
    }
  }
}
