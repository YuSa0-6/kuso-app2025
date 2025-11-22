# 🎴 なんじゃもんじゃオンライン

オンラインマルチプレイヤー対応の「なんじゃもんじゃ」ゲームです。友達と一緒にリアルタイムで楽しめます！

## ✨ 主要機能

### 部屋システム
- 部屋作成・参加機能
- ルームIDでの部屋共有
- 最大6人まで参加可能

### ゲームロジック
- **初登場キャラ**: 全員で名付け → ランダム選択
- **既出キャラ**: タイピング勝負（最速正解者が勝利）
- 「忘れた」ボタンで再名付け
- 60秒タイムアウト機能
- 全角/半角自動正規化

### リアルタイム同期
- Supabase Realtimeで完全同期
- プレイヤー参加/退出の自動検知
- 途中退出時のゲーム終了処理

### UI/UX
- カラフルで楽しいデザイン
- スムーズなアニメーション
- レスポンシブ対応

## 📁 プロジェクト構成

```
kuso-app2025/
├── src/
│   ├── App.jsx              # メインアプリケーション
│   ├── App.css              # スタイル
│   ├── main.jsx             # Reactエントリポイント
│   ├── index.css            # グローバルCSS
│   └── supabaseClient.js    # Supabase設定
├── public/
│   └── image.png            # カード画像（6x6グリッド）
├── package.json             # 依存関係
├── vite.config.js           # Vite設定
├── index.html               # HTMLテンプレート
├── supabase_schema.sql      # データベーススキーマ
├── .env.example             # 環境変数サンプル
├── .gitignore               # Git除外設定
├── README.md                # このファイル
├── QUICKSTART.md            # クイックスタートガイド
└── ADR.md                   # アーキテクチャ決定記録
```

## 🚀 クイックスタート

詳細なセットアップガイドは [QUICKSTART.md](./QUICKSTART.md) を参照してください。

### 1. Supabaseプロジェクト作成

1. https://supabase.com/ でアカウント作成
2. 新規プロジェクト作成
3. `supabase_schema.sql` を SQL Editor で実行
4. Database → Replication で `players` と `game_states` を有効化
5. Settings → API から URL と Key を取得

### 2. ローカル環境で起動

```bash
# 依存関係のインストール
npm install

# 環境変数の設定
cp .env.example .env
# .envを編集してSupabaseの情報を入力

# 開発サーバー起動
npm run dev
```

### 3. カード画像の配置

`public/image.png` に6x6グリッドのキャラクター画像を配置してください。最初の15キャラクターが使用されます。

## 🎮 遊び方

### ホストがやること
1. 「部屋を作成」で部屋を作る
2. 表示されたルームIDを友達に共有
3. 全員揃ったら「ゲーム開始」

### 参加者がやること
1. 「部屋に参加」を選択
2. ルームIDを入力
3. 名前を入力して参加

### ゲームプレイ
1. 手番の人がカードをめくる
2. 初登場: 名前を考えて入力
3. 既出: 素早く名前を入力
4. 最速正解者が場のカードを獲得

## 🔧 カスタマイズ

### カード画像の変更

`public/image.png` を自分の画像に差し替えるだけ！
- 6x6のグリッドレイアウト
- 最初の15キャラクターが使用されます

### デザインのカスタマイズ

`src/App.css` の CSS変数を変更:

```css
:root {
  --primary: #FF6B9D;     /* メインカラー */
  --secondary: #4ECDC4;   /* セカンダリカラー */
  --accent: #FFE66D;      /* アクセントカラー */
}
```

### ゲームルールの調整

`src/App.jsx` で以下を変更可能:
- タイムアウト時間（デフォルト: 60秒）
- 名前の最大文字数（デフォルト: 15文字）
- プレイヤー数の上限（デフォルト: 6人）

## 📝 技術仕様

### フロントエンド
- **React 18** + **Vite**
- カスタムCSS（Nunito & Fredokaフォント）
- レスポンシブデザイン

### バックエンド
- **Supabase Realtime** (PostgreSQL)
- クライアントサイドロジック（ホストがマスター）
- 自動同期とリアルタイム更新

### データフロー
1. ホストがゲーム状態を更新
2. Supabaseに保存
3. Realtimeで全クライアントに配信
4. 各クライアントが画面更新

## 🚢 デプロイ

### Vercel（推奨）

```bash
# GitHubにプッシュ
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main

# Vercelでインポート
# 環境変数を設定してデプロイ
```

### Netlify

```bash
# ビルド
npm run build

# Netlifyでドラッグ&ドロップデプロイ
# または CLI: netlify deploy --prod
```

## 🐛 トラブルシューティング

### Realtimeが動かない
→ Supabaseの Replication 設定を確認

### 画像が表示されない
→ `public/image.png` の存在を確認

### 環境変数エラー
→ `.env` ファイルが正しく設定されているか確認

## 📚 ドキュメント

- [QUICKSTART.md](./QUICKSTART.md) - クイックスタートガイド
- [ADR.md](./ADR.md) - アーキテクチャ決定記録

## 📄 ライセンス

MIT License

## 🙏 謝辞

このプロジェクトは「なんじゃもんじゃ」カードゲームにインスパイアされて作成されました。
