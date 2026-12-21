# 引き継ぎ：Expo アプリへの移植

- 日付：2026-12-20（2026-12-21 に図の部分を削除）
- ブランチ：`claude/brave-heisenberg-wnfb0o`
- 実装は Application チャットが引き継いだ。アプリの最新は Application のブランチを見る
- 2026-12-21 のユーザーの決定で、アプリはクイズ（ホーム＋問題）が中心になり、図で見せる画面はやめた。図の画面に関する引き継ぎは消した

## 渡したもの（図以外）

| もの | ファイル | 中身 |
|---|---|---|
| 画面の土台 | `src/app/_layout.tsx` | Expo Router。ルートは `src/app` に置く |
| タブバー | `src/components/TabBar.tsx` | 自作のタブバー。高さ 84、選択中だけシアン |
| 色・文字 | `src/theme.ts` | 見た目の決まりの値。正本は [docs/ui/](ui/README.md) |
| 部品 | `src/components/ui.tsx`、`Toast.tsx`、`Icons.tsx` | ボタン、シート、パンくず、一言のお知らせ、アイコン |

## 気をつける所

- docs.expo.dev はネットワークで止められていた。API は node_modules の型定義で確認した
- Web では、SVG の文字に書体を指定しないと明朝体になる
- iPhone・Android の実機と Expo Go では、まだ動かしていない
- `npx expo lint` はまだ（ESLint の設定が入っていない）
