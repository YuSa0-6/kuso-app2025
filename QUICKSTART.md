# 🚀 クイックスタートガイド

このガイドでは、なんじゃもんじゃオンラインを最速でセットアップして動かす方法を説明します。

## 📋 前提条件

- Node.js 16.0以降がインストールされていること
- npm または yarn がインストールされていること
- Supabaseアカウント（無料）

## ⏱️ 所要時間

約15分で完了します！

## ステップ1: リポジトリのクローン（2分）

```bash
# リポジトリをクローン
git clone <your-repo-url>
cd kuso-app2025

# 依存関係をインストール
npm install
```

## ステップ2: Supabaseプロジェクトの作成（5分）

### 2.1 アカウント作成とプロジェクト作成

1. https://supabase.com/ にアクセス
2. 「Start your project」をクリック
3. GitHubアカウントでサインイン
4. 「New Project」をクリック
5. プロジェクト名を入力（例: nanjya-monjya-game）
6. データベースパスワードを設定（必ず保存してください）
7. リージョンを選択（日本の場合: Northeast Asia (Tokyo)）
8. 「Create new project」をクリック
9. プロジェクトが準備できるまで1-2分待ちます

### 2.2 データベーススキーマの作成

1. 左サイドバーの「SQL Editor」をクリック
2. 「New query」をクリック
3. `supabase_schema.sql` ファイルの内容をコピー
4. エディタに貼り付け
5. 「Run」をクリック
6. 成功メッセージを確認

### 2.3 Realtime機能の有効化

1. 左サイドバーの「Database」をクリック
2. 「Replication」タブを選択
3. 以下のテーブルを探して有効化:
   - `players` - トグルをONに
   - `game_states` - トグルをONに

### 2.4 API認証情報の取得

1. 左サイドバーの「Settings」をクリック
2. 「API」を選択
3. 以下の情報をコピー:
   - **Project URL** (例: `https://xxxxx.supabase.co`)
   - **anon public key** (長い文字列)

## ステップ3: 環境変数の設定（2分）

```bash
# .env.exampleをコピー
cp .env.example .env
```

`.env` ファイルを開いて、Supabaseの情報を入力:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## ステップ4: カード画像の準備（3分）

### オプションA: サンプル画像を使う

1. インターネットで「なんじゃもんじゃ カード」を検索
2. 6x6グリッドの画像を見つける
3. `public/image.png` として保存

### オプションB: 自分で作成する

1. 画像編集ソフトで6x6のグリッド画像を作成
2. 各セルにキャラクターを配置（最初の15個が使用されます）
3. `public/image.png` として保存

### オプションC: 画像なしで試す

画像がない場合でもゲームは動作します（カードIDがテキストで表示されます）

## ステップ5: 開発サーバーの起動（1分）

```bash
npm run dev
```

ブラウザで http://localhost:5173 を開きます。

## ステップ6: 動作確認（2分）

### 6.1 部屋を作成

1. 名前を入力（例: テストユーザー1）
2. 「部屋を作成」をクリック
3. ルームIDが表示されることを確認

### 6.2 別のブラウザ/タブで参加

1. シークレットウィンドウまたは別のブラウザを開く
2. http://localhost:5173 にアクセス
3. 名前を入力（例: テストユーザー2）
4. ルームIDを入力
5. 「部屋に参加」をクリック
6. 両方のウィンドウでプレイヤーが表示されることを確認

### 6.3 ゲームを開始

1. ホストのウィンドウで「ゲーム開始」をクリック
2. カードをめくる
3. 名前を入力してゲームが進行することを確認

## 🎉 完了！

おめでとうございます！なんじゃもんじゃオンラインが正常に動作しています。

## 次のステップ

### デプロイする

友達と遊ぶために、アプリをインターネットに公開しましょう。

#### Vercelでデプロイ（推奨）

```bash
# Vercel CLIをインストール
npm i -g vercel

# デプロイ
vercel

# プロンプトに従って設定
# 環境変数を設定する際、.envの内容を入力
```

または、Vercelのウェブサイトから:

1. https://vercel.com にアクセス
2. GitHubリポジトリをインポート
3. 環境変数を設定:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. デプロイ

### カスタマイズする

- [README.md](./README.md) の「カスタマイズ」セクションを参照
- カラースキームを変更
- タイムアウト時間を調整
- ゲームルールを改変

## 🐛 トラブルシューティング

### 「ゲーム状態の初期化に失敗しました」エラー

**原因**: Supabaseのスキーマが正しく設定されていない

**解決方法**:
1. Supabase SQL Editorで以下を実行:
```sql
SELECT * FROM game_states LIMIT 1;
```
2. エラーが出る場合、`supabase_schema.sql` を再実行

### Realtimeが動作しない

**原因**: Replicationが有効化されていない

**解決方法**:
1. Supabase → Database → Replication
2. `players` と `game_states` をONに

### 「部屋が見つかりません」エラー

**原因**: データベース接続エラーまたはルームIDの不一致

**解決方法**:
1. `.env` ファイルのURLとキーを確認
2. ブラウザのコンソールでエラーメッセージを確認
3. Supabaseプロジェクトが起動しているか確認

### 環境変数が読み込まれない

**原因**: Viteの環境変数は `VITE_` プレフィックスが必要

**解決方法**:
1. 環境変数名が `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` であることを確認
2. 開発サーバーを再起動: `Ctrl+C` → `npm run dev`

### カード画像が表示されない

**原因**: 画像パスが正しくない

**解決方法**:
1. `public/image.png` が存在するか確認
2. ファイル名が `image.png` であることを確認（大文字小文字も一致）
3. ブラウザのコンソールで404エラーがないか確認

## 📚 さらに詳しく

- [README.md](./README.md) - 完全なドキュメント
- [ADR.md](./ADR.md) - 技術的な決定の背景
- [Supabase Documentation](https://supabase.com/docs) - Supabaseの公式ドキュメント

## 💬 サポート

問題が解決しない場合は、GitHubのIssuesで質問してください。
