// 問題の仕組みと画面の境目。画面（src/app/quiz, src/components/Quiz.tsx）はここにある形だけを使う

/** 問題1つ */
export type Question = {
  /** 問題の id。要素の説明なら要素の id、要素の中の用語なら「要素の id:用語」、セキュリティの用語なら「term:id」 */
  id: string;
  /** 答え（1文字ずつ） */
  answer: string[];
  /** 問題文（単語の説明。答えが出てくる所は〇〇で伏せてある） */
  text: string;
  /** 分野（層の短い名前、またはセキュリティ管理・セキュリティ技術・暗号・認証） */
  field: string;
};

/** 1問の答え合わせの結果（保存用） */
export type Result = { id: string; ok: boolean };

/** 答えた問題の記録。まちがえたときは、選んだところまでの文字（typed）も残す */
export type LogItem = { q: Question; ok: boolean; typed?: string };

/**
 * 今の段階。
 * loading：問題を選んでいる / answer：答えている / right：正解した / wrong：まちがえた / finished：全部おわって記録を保存した
 */
export type Phase = 'loading' | 'answer' | 'right' | 'wrong' | 'finished';

/** 画面が動きを付けるための合図。seq は合図のたびに1つ増える */
export type QuizEvent = { kind: 'none' | 'question' | 'step' | 'right' | 'wrong' | 'finished'; seq: number };

export type QuizSession = {
  phase: Phase;
  /** 今の問題（loading と finished では null） */
  question: Question | null;
  /** 何問目か（0から）と全部の数 */
  index: number;
  total: number;
  /** 答えの何文字目まで入れたか */
  filled: number;
  /** 候補の前に付く、入れ終わった文字（正解した直後も、最後の文字を選ぶ前の形のまま） */
  prefix: string;
  /** 次の1文字の候補（4つ） */
  choices: string[];
  /** まちがえたときに選んだ文字 */
  bad?: string;
  /** 答えが出たときに選んだ候補の位置と、正解かどうか */
  hit?: { i: number; ok: boolean };
  /** 答えた問題の記録（古い順） */
  log: LogItem[];
  event: QuizEvent;
  /** 候補を選ぶ（answer のときだけ効く） */
  pick: (i: number) => void;
  /** 次の問題へ進む（right / wrong のときだけ効く）。いつ進めるかは画面が決める */
  advance: () => void;
};
