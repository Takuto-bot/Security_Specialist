// まちがえた問題を覚えておく（次の回で先に出す）
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Result } from './types';

const WRONG_KEY = 'quiz.wrong.v1';

export async function loadWrong(): Promise<string[]> {
  try {
    const v = await AsyncStorage.getItem(WRONG_KEY);
    return v ? (JSON.parse(v) as string[]) : [];
  } catch {
    return [];
  }
}

/** 今回正解したものは外し、まちがえたものを足す */
export async function saveResult(results: Result[]) {
  const before = await loadWrong();
  const ok = results.filter((r) => r.ok).map((r) => r.id);
  const ng = results.filter((r) => !r.ok).map((r) => r.id);
  const next = [...ng, ...before.filter((id) => !ok.includes(id) && !ng.includes(id))];
  try {
    await AsyncStorage.setItem(WRONG_KEY, JSON.stringify(next));
  } catch {
    // 保存できなくても問題は続けられる
  }
  return next;
}
