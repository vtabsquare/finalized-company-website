CREATE TABLE av_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 login text UNIQUE NOT NULL,
 password_hash text NOT NULL,
 admin boolean NOT NULL DEFAULT false,
 enabled boolean NOT NULL DEFAULT true,
 rotate boolean NOT NULL DEFAULT true,
 vault text NOT NULL,
 version int NOT NULL DEFAULT 1,
 created_at timestamptz DEFAULT now(),
 last_login timestamptz
);
CREATE UNIQUE INDEX av_single_owner ON av_accounts(admin) WHERE admin;
CREATE TABLE av_sessions (
 digest text PRIMARY KEY,
 account uuid NOT NULL REFERENCES av_accounts(id) ON DELETE CASCADE,
 version int NOT NULL,
 expires timestamptz NOT NULL,
 touched timestamptz DEFAULT now()
);
CREATE INDEX av_sessions_user ON av_sessions(account);
CREATE TABLE av_limits (bucket text PRIMARY KEY, attempts int NOT NULL, until_time timestamptz NOT NULL);
CREATE TABLE av_audit (at_time timestamptz DEFAULT now(), actor uuid NOT NULL, verb text NOT NULL, target uuid NOT NULL);
GRANT SELECT, INSERT(login,password_hash,vault), UPDATE(password_hash,enabled,rotate,version,last_login) ON av_accounts TO av_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON av_sessions, av_limits TO av_app;
GRANT INSERT ON av_audit TO av_app;
CREATE TABLE av_approvals (
  browser_hash text PRIMARY KEY,
  mail_hash text UNIQUE NOT NULL,
  account uuid NOT NULL REFERENCES av_accounts(id) ON DELETE CASCADE,
  version int NOT NULL,
  reference text NOT NULL,
  device text NOT NULL,
  state text NOT NULL DEFAULT 'waiting'
    CHECK (state IN ('waiting','approved','denied','used','cancelled')),
  requested timestamptz NOT NULL DEFAULT now(),
  expires timestamptz NOT NULL DEFAULT now() + interval '5 minutes'
);
CREATE INDEX av_approvals_expiry ON av_approvals(expires);
GRANT SELECT, INSERT, UPDATE(state), DELETE ON av_approvals TO av_app;
