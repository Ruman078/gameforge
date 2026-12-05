ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE users ADD COLUMN google_sub text;
CREATE UNIQUE INDEX users_google_sub_unique ON users(google_sub) WHERE google_sub IS NOT NULL;
ALTER TABLE users ADD CONSTRAINT users_have_login_method CHECK (password_hash IS NOT NULL OR google_sub IS NOT NULL);
