# リアルテニス 2027

ブラウザで無料で遊べる3Dテニスゲームです。インストールは不要で、スマホ・タブレット・パソコンで動きます。

**▶ 遊ぶ: https://20231014-mita.github.io/real-tennis-2027/**

## モード

- 試合（CPU戦）／ワールドツアー／トーナメント
- ダブルス
- 2人対戦
- チャレンジ（ラリー20回・エース・的あて・ボレー）と毎日チャレンジ

コートはハード・クレー・芝、時間と天気は昼・夕方・ナイター・雨から選べます。

## 操作

| | スマホ | パソコン（1人プレイ） |
|---|---|---|
| 移動 | 左下のスティック | 矢印キー |
| 打つ | 打つ | J / スペース |
| スライス | スライス | K |
| ロブ | ロブ | L |
| スマッシュ | スマッシュ | I |
| 一時停止 | 右上の II | Esc / P |

ボールが来る少し前に押すのがコツです。サーブはボタンでトス、頂点でもう一度押して打ちます。
動きが重いときは、設定の「画質」を「軽い」にしてください。

## 手元で動かす

```
python3 -m http.server 8000
```

ブラウザで http://localhost:8000/ を開きます（index.html を直接開くと、モデルを読み込めません）。
three.js とフォントはCDNから読み込むため、インターネット接続が必要です。

## 素材とライブラリ

- [three.js](https://threejs.org/) r149（MIT License）
- 人体・肌・髪・服の元データ: [MakeHuman](http://www.makehumancommunity.org/) / [MPFB2](https://github.com/makehumancommunity/mpfb2) とコミュニティ素材（CC0 1.0）。[humanforge](https://github.com/abdulrehman043/humanforge) の収録版を加工して使用
  - 髪型の作者: culturalibre、RehmanPolanski ほか
- フォント: Barlow Condensed、Noto Sans JP（SIL Open Font License）

登場する選手は架空の人物です。
