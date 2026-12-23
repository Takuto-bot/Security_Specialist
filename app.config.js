// app.json の設定に、Web版を置く場所（GitHub Pages のサブパス）だけを足す。
// EXPO_BASE_URL は公開用の GitHub Actions が入れる。手元の `expo start` では空のまま（ルートで動く）。
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.EXPO_BASE_URL ?? '' },
});
