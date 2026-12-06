CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS organizations (
  id text PRIMARY KEY, name text NOT NULL, slug text UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY, organization_id text REFERENCES organizations(id), name text NOT NULL,
  email text UNIQUE NOT NULL, role text NOT NULL CHECK (role IN ('Super Admin','Organization Admin','Quality Manager','Reviewer','Support Agent')),
  password_hash text NOT NULL, active boolean NOT NULL DEFAULT true, payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS conversations (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), subject text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('Phone','Email','Chat')), assigned_agent_id text,
  created_at timestamptz NOT NULL, payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS conversations_org_created_idx ON conversations(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS conversations_transcript_idx ON conversations USING gin (to_tsvector('english', payload::text));
CREATE TABLE IF NOT EXISTS knowledge_documents (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), title text NOT NULL,
  doc_type text NOT NULL, version text NOT NULL, content text NOT NULL, embedding vector(128) NOT NULL,
  updated_at timestamptz NOT NULL, payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS knowledge_embedding_idx ON knowledge_documents USING ivfflat (embedding vector_cosine_ops) WITH (lists=32);
CREATE INDEX IF NOT EXISTS knowledge_tenant_idx ON knowledge_documents(organization_id);
CREATE TABLE IF NOT EXISTS criteria_configs (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), name text NOT NULL,
  version integer NOT NULL, published boolean NOT NULL DEFAULT false, payload jsonb NOT NULL,
  UNIQUE(organization_id, name, version)
);
CREATE TABLE IF NOT EXISTS prompt_versions (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), name text NOT NULL,
  version integer NOT NULL, model text NOT NULL, status text NOT NULL, payload jsonb NOT NULL,
  UNIQUE(organization_id, name, version)
);
CREATE TABLE IF NOT EXISTS evaluations (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), conversation_id text NOT NULL REFERENCES conversations(id),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100), status text NOT NULL, model text NOT NULL,
  prompt_version_id text NOT NULL REFERENCES prompt_versions(id), criteria_config_id text NOT NULL REFERENCES criteria_configs(id),
  result jsonb NOT NULL, human_result jsonb, latency_ms integer NOT NULL, tokens integer NOT NULL,
  cost_usd numeric(12,6) NOT NULL, created_at timestamptz NOT NULL, execution_id text UNIQUE NOT NULL, payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS evaluations_org_created_idx ON evaluations(organization_id, created_at DESC);
CREATE TABLE IF NOT EXISTS evaluation_jobs (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), conversation_id text NOT NULL REFERENCES conversations(id),
  status text NOT NULL, attempts integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL, error text, payload jsonb NOT NULL,
  UNIQUE(organization_id, conversation_id, id)
);
CREATE INDEX IF NOT EXISTS jobs_claim_idx ON evaluation_jobs(status, created_at) WHERE status='queued';
CREATE TABLE IF NOT EXISTS reference_datasets (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), name text NOT NULL,
  description text NOT NULL, created_at timestamptz NOT NULL, payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS reference_cases (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), conversation_id text NOT NULL REFERENCES conversations(id),
  expected_finding text NOT NULL, expected_score integer NOT NULL, payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS regression_runs (
  id text PRIMARY KEY, organization_id text NOT NULL REFERENCES organizations(id), model text NOT NULL,
  accuracy numeric(8,6) NOT NULL, precision numeric(8,6) NOT NULL, recall numeric(8,6) NOT NULL,
  score_deviation numeric(8,4) NOT NULL, passed boolean NOT NULL, payload jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id), expires_at timestamptz NOT NULL
);

-- Row-level security is enabled for tenant-owned data. The API sets app.organization_id on scoped transactions.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['users','conversations','knowledge_documents','criteria_configs','prompt_versions','evaluations','evaluation_jobs','reference_datasets','reference_cases','regression_runs'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', t);
    EXECUTE format('CREATE POLICY tenant_isolation ON %I USING (organization_id = current_setting(''app.organization_id'', true) OR current_setting(''app.is_super_admin'', true) = ''true'') WITH CHECK (organization_id = current_setting(''app.organization_id'', true) OR current_setting(''app.is_super_admin'', true) = ''true'')', t);
  END LOOP;
END $$;
