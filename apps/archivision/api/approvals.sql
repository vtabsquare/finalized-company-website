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
