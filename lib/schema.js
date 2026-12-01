// Core schema for new installations. CREATE IF NOT EXISTS leaves existing tables intact.
module.exports = [
  `CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY, username text NOT NULL, pass_hash text NOT NULL,
    name text NOT NULL, genero text NOT NULL DEFAULT 'M', classe int NOT NULL DEFAULT 10,
    sala text NOT NULL DEFAULT '', curso text NOT NULL DEFAULT 'Informática',
    estados text[] NOT NULL DEFAULT '{}', bio text NOT NULL DEFAULT '', foto text,
    role text NOT NULL DEFAULT 'aluno', status text NOT NULL DEFAULT 'ativo', avisos int NOT NULL DEFAULT 0
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users(lower(username))`,
  `CREATE TABLE IF NOT EXISTS messages (id bigserial PRIMARY KEY, user_id int NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS dms (id bigserial PRIMARY KEY, from_id int NOT NULL, to_id int NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS friendships (a int NOT NULL, b int NOT NULL, accepted boolean NOT NULL DEFAULT false, PRIMARY KEY(a,b))`,
  `CREATE TABLE IF NOT EXISTS likes (from_id int NOT NULL, to_id int NOT NULL, PRIMARY KEY(from_id,to_id))`
];
