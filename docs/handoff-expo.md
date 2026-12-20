# 引き継ぎ：Expo アプリへの移植（Infra・アプリケーション層）

- 日付：2026-12-20
- ブランチ：`claude/brave-heisenberg-wnfb0o`（`claude/dazzling-franklin-k8xbfd` を取り込み済み。企画書 7章の全体UIはそちらの最新）
- 実装はこの先 Application チャットが引き継ぐ

## できている所

| 画面 | ファイル | 中身 |
|---|---|---|
| タブ5つ | `src/app/_layout.tsx`、`src/components/TabBar.tsx` | ホーム / Infra / Crypto / Attack / GRC。高さ84、選択中だけシアン |
| ホーム | `src/app/index.tsx` | 続きから（アプリケーション層）と4分野の入口だけ。進み具合は未 |
| Infra 第1段 動く旅 | `src/app/infra/index.tsx`、`src/components/InfraJourney.tsx` | キャンバス InfraFlow を移植。7秒で1周、荷物が大きく・小さくなる、通った層が光る。帯を押すと第2段 |
| 第2段・第3段 | `src/app/infra/[layer].tsx`、`src/components/LayerPathMap.tsx` | アプリケーション層だけ。荷物が通る道（ブラウザ／メールソフトで交互）、横の矢印に灰色の粒。要素を押すと関係だけ光ってシート |
| 第4段 | `src/app/infra/element/[id].tsx` | 11要素すべて。「関係・動き」の切り替え（動きのない要素は「構造」「比較」と出す） |
| 関係タブ | `src/components/RelationMap.tsx` | 要素を中心にした放射状のマップ。線に灰色の粒。移動・末端・用語・比較・②へ・別の層で押したときの動きを分けた |
| 動きタブ | `src/components/MotionPlayer.tsx` | 自動で繰り返し再生（1ステップ3秒）。「‹」「一時停止（枠だけ）」「›」。今の矢印は常に1本 |
| データ | `src/data/application.ts`、`types.ts`、`layers.ts` | 情報設計図 6章から。マップの座標もここ |
| 色・文字 | `src/theme.ts` | 企画書 7章の値 |

- `src/app` の外に部品とデータを置いた（AGENTS.md のルール）
- 「動きを減らす」がオンなら、粒・荷物・自動再生を止める（`src/lib/motion.ts` の `useReducedMotion`）
- 粒は `requestAnimationFrame` で動かしている。重ければ Reanimated などへ替える

## できていない所

- アプリケーション層以外の3層（第2段以降）は「準備中」の画面だけ。道に乗せる要素が未決のため
- Crypto・Attack・GRC は「準備中」の画面だけ
- 別の層・Crypto への移動は、押すと一言出るだけ
- 検索はない
- 第3段の「開く」ボタンは高さ52のまま（大きすぎるという話は保留のまま）

## キャンバスとずれている所（決めてほしい）

- 第4段 関係タブ：キャンバス Stage4Rel は「道のマップ」。こちらは放射状のマップにしている
- 第2段 アプリケーション層の中身：キャンバス Stage2App（型の確認・中身は仮）ではなく、情報設計図 6章に合わせた。ドメイン名を道に乗せ「宛先として入る → メッセージ」としたのは、設計図にない関係
- 第4段の2つめのタブ名と関係タブの形、主ボタンの高さは、その後 docs/ui/README.md の「決まったこと」で決まった。そちらを正とする
- 説明文はすべて仮。試験の観点での確認がまだ

## 確認したこと・まだのこと

- `npx tsc --noEmit`：通る
- `npx expo export --platform web`：通る
- Web版（`expo export` したものを 390×844 で）：第1段 → 第2段 → DNS を押してシート → 第4段の関係・動き → ホーム。表示を画面で確認し、JSのエラーはなし
  - 直したこと：SVG の中の押せる要素に `accessibilityRole="button"` を付けると、Web では `<button>` になって描かれない。そのため役割はネイティブだけに付ける（`SVG_BUTTON`）。また SVG の文字は Web だと明朝体になるので、`SVG_FONT` を指定した
  - 見た目の細かい所（第1段の帯の上に文字が重なる、など）は詰めていない
- iPhone・Android の実機と Expo Go では、まだ動かしていない
- `npx expo lint` はまだ（ESLint の設定が入っていない）

## 動かし方

```bash
npm install
npx expo start
```

使い捨ての HTML 試作は `prototype/application-layer/index.html`（中身は同じ。比べる用）。
