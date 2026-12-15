# ROI Studio

日本語でやりとりする。環境構築、操作例、計算の前提は [README.md](README.md) にまとめている。

- 操作の起点は `src/components/ROISimulator.tsx`。入力はReact Hook Form、表示はSVGとCSS。データはブラウザのメモリ内で扱う。
- `src/models/scenario.ts` は月間時間から年間時間を求め、無効な入力を計算から外す。金融指標は `ROICalculator.ts` に集約する。UIとレポートで別々に計算しない。
- 変更後は `npm run lint`、`npm test`、`npm run build`。表示変更ではREADMEの試算例をスマホ幅とデスクトップで確認する。
