CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  username text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE refresh_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_sessions_user ON refresh_sessions(user_id);
CREATE INDEX refresh_sessions_expiry ON refresh_sessions(expires_at);
CREATE TABLE user_preferences (
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  preferences jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  metadata jsonb NOT NULL,
  startup_scene_id text NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX projects_owner_recent ON projects(user_id, updated_at DESC);
CREATE TABLE scenes (
  project_id uuid NOT NULL REFERENCES projects ON DELETE CASCADE,
  id text NOT NULL,
  position integer NOT NULL,
  settings jsonb NOT NULL,
  PRIMARY KEY (project_id, id)
);
ALTER TABLE projects ADD CONSTRAINT startup_scene_in_project
  FOREIGN KEY (id, startup_scene_id) REFERENCES scenes(project_id,id)
  DEFERRABLE INITIALLY DEFERRED;
CREATE TABLE game_objects (
  project_id uuid NOT NULL,
  scene_id text NOT NULL,
  id text NOT NULL,
  parent_id text,
  position integer NOT NULL,
  components jsonb NOT NULL,
  PRIMARY KEY (project_id, scene_id, id),
  FOREIGN KEY (project_id, scene_id) REFERENCES scenes ON DELETE CASCADE,
  FOREIGN KEY (project_id, scene_id, parent_id) REFERENCES game_objects
    DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE events (
  project_id uuid NOT NULL,
  scene_id text NOT NULL,
  position integer NOT NULL,
  definition jsonb NOT NULL,
  PRIMARY KEY (project_id, scene_id, position),
  FOREIGN KEY (project_id, scene_id) REFERENCES scenes ON DELETE CASCADE
);
CREATE TABLE assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects ON DELETE CASCADE,
  name text NOT NULL,
  mime_type text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0),
  file_data bytea NOT NULL,
  content_hash text NOT NULL,
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (octet_length(file_data) = byte_size)
);
CREATE INDEX assets_project ON assets(project_id);
CREATE TABLE project_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects ON DELETE CASCADE,
  name text NOT NULL,
  revision integer NOT NULL,
  document jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX versions_project_recent ON project_versions(project_id, created_at DESC);
