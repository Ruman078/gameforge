CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL,
  game_title text NOT NULL CHECK (length(game_title) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('copyright', 'personal-data', 'malware', 'abuse', 'other')),
  details text NOT NULL CHECK (length(details) BETWEEN 10 AND 1500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Keep report context when a game is unpublished or its account is deleted.
CREATE INDEX reports_open_recent ON reports(created_at DESC) WHERE status = 'open';
CREATE INDEX reports_game_recent ON reports(game_id, created_at DESC);
