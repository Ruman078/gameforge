CREATE TABLE published_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES projects ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  creator_name text NOT NULL CHECK (length(creator_name) BETWEEN 1 AND 48),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  template text NOT NULL DEFAULT '',
  thumbnail_path text NOT NULL,
  game_html text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 4194304),
  content_hash text NOT NULL CHECK (content_hash ~ '^[0-9a-f]{64}$'),
  published_at timestamptz NOT NULL DEFAULT now(),
  CHECK (octet_length(game_html) = byte_size)
);
CREATE INDEX published_games_user ON published_games(user_id);
CREATE INDEX published_games_latest ON published_games(published_at DESC);
