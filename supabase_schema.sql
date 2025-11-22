-- プレイヤーテーブル
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  name TEXT NOT NULL,
  score INTEGER DEFAULT 0,
  is_host BOOLEAN DEFAULT FALSE,
  is_connected BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ゲーム状態テーブル
CREATE TABLE IF NOT EXISTS game_states (
  room_id TEXT PRIMARY KEY,
  mode TEXT DEFAULT 'waiting', -- 'waiting', 'playing', 'naming', 'typing', 'finished'
  deck JSONB DEFAULT '[]'::jsonb,
  field_cards JSONB DEFAULT '[]'::jsonb,
  character_names JSONB DEFAULT '{}'::jsonb,
  naming_submissions JSONB DEFAULT '{}'::jsonb,
  typing_submissions JSONB DEFAULT '{}'::jsonb,
  current_card JSONB,
  current_card_index INTEGER DEFAULT 0,
  current_player_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_players_room_id ON players(room_id);
CREATE INDEX IF NOT EXISTS idx_players_connected ON players(room_id, is_connected);

-- 更新時刻の自動更新トリガー
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_game_states_updated_at
  BEFORE UPDATE ON game_states
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Realtime有効化のための設定
-- Supabaseダッシュボードで以下のテーブルのReplicationを有効にしてください:
-- 1. players
-- 2. game_states
