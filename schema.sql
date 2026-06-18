-- ═══════════════════════════════════════════════════════════════════════════
--  LexBharat — PostgreSQL Schema
--  Run: psql -U postgres -d lexbharat -f schema.sql
--  (Create DB first: CREATE DATABASE lexbharat;)
-- ═══════════════════════════════════════════════════════════════════════════

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- trigram for fuzzy search
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ─────────────────────────────────────────────────────────────────────────────
--  USERS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('user', 'editor', 'admin');
CREATE TYPE user_plan AS ENUM ('free', 'premium', 'firm');
CREATE TYPE profession_type AS ENUM ('advocate', 'judge', 'in-house', 'student', 'academic', 'other');

CREATE TABLE users (
  id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                    VARCHAR(80)       NOT NULL,
  email                   VARCHAR(255)      NOT NULL UNIQUE,
  password_hash           TEXT              NOT NULL,
  role                    user_role         NOT NULL DEFAULT 'user',
  plan                    user_plan         NOT NULL DEFAULT 'free',
  subscription_expiry     TIMESTAMPTZ,
  profession              profession_type,
  bar_enrollment          VARCHAR(50),
  firm                    VARCHAR(120),
  newsletter_subscribed   BOOLEAN           NOT NULL DEFAULT FALSE,
  reset_password_token    TEXT,
  reset_password_expire   TIMESTAMPTZ,
  last_login              TIMESTAMPTZ,
  is_active               BOOLEAN           NOT NULL DEFAULT TRUE,
  created_at              TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email    ON users (email);
CREATE INDEX idx_users_plan     ON users (plan) WHERE is_active = TRUE;

-- ─────────────────────────────────────────────────────────────────────────────
--  JUDGMENTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TYPE court_type AS ENUM (
  'SC', 'Delhi HC', 'Bombay HC', 'Madras HC', 'Calcutta HC',
  'Karnataka HC', 'Gujarat HC', 'Allahabad HC', 'Kerala HC',
  'Rajasthan HC', 'Andhra Pradesh HC', 'Telangana HC',
  'Punjab & Haryana HC', 'NCLAT', 'NCLT', 'NGT', 'SAT', 'ITAT', 'CESTAT', 'Other'
);

CREATE TYPE practice_area AS ENUM (
  'Constitutional', 'Criminal', 'IBC', 'Tax', 'Property', 'Arbitration',
  'Corporate', 'Labour', 'Family', 'Environment', 'FEMA', 'IP',
  'Consumer', 'Banking', 'Securities', 'Competition', 'Data Protection',
  'Telecom', 'Media', 'Healthcare', 'Other'
);

CREATE TABLE judgments (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  judgment_id       VARCHAR(20)  NOT NULL UNIQUE,        -- j001, j102 etc.
  court             court_type   NOT NULL,
  court_name        VARCHAR(120),
  area              practice_area NOT NULL,
  judgment_date     VARCHAR(30),                          -- display string
  judgment_date_iso DATE,                                 -- for sorting
  title             TEXT         NOT NULL,
  citation          VARCHAR(255),
  bench             VARCHAR(255),
  holding           TEXT         NOT NULL,
  significance      TEXT,
  source_url        TEXT,
  indian_kanoon_url TEXT,
  view_count        INTEGER      NOT NULL DEFAULT 0,
  is_featured       BOOLEAN      NOT NULL DEFAULT FALSE,
  is_published      BOOLEAN      NOT NULL DEFAULT TRUE,
  published_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  -- Full-text search vector (auto-maintained by trigger)
  search_vector     TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(citation, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(holding, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(significance, '')), 'D')
  ) STORED
);

-- Acts referred (array stored as separate table for queryability)
CREATE TABLE judgment_acts (
  judgment_id  UUID          NOT NULL REFERENCES judgments(id) ON DELETE CASCADE,
  act_ref      VARCHAR(255)  NOT NULL,
  PRIMARY KEY (judgment_id, act_ref)
);

-- Tags
CREATE TABLE judgment_tags (
  judgment_id  UUID          NOT NULL REFERENCES judgments(id) ON DELETE CASCADE,
  tag          VARCHAR(80)   NOT NULL,
  PRIMARY KEY (judgment_id, tag)
);

-- Cited landmark cases
CREATE TABLE judgment_citations (
  judgment_id  UUID          NOT NULL REFERENCES judgments(id) ON DELETE CASCADE,
  cited_key    VARCHAR(120)  NOT NULL,   -- e.g. 'puttaswamy', 'lalita kumari'
  PRIMARY KEY (judgment_id, cited_key)
);

-- Indexes
CREATE INDEX idx_judgments_search    ON judgments USING GIN (search_vector);
CREATE INDEX idx_judgments_court     ON judgments (court, judgment_date_iso DESC) WHERE is_published = TRUE;
CREATE INDEX idx_judgments_area      ON judgments (area, judgment_date_iso DESC) WHERE is_published = TRUE;
CREATE INDEX idx_judgments_featured  ON judgments (is_featured, judgment_date_iso DESC) WHERE is_published = TRUE;
CREATE INDEX idx_judgment_acts_ref   ON judgment_acts (act_ref);

-- ─────────────────────────────────────────────────────────────────────────────
--  ARTICLES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE articles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           TEXT          NOT NULL,
  slug            VARCHAR(120)  NOT NULL UNIQUE,
  category        VARCHAR(60)   NOT NULL,
  excerpt         VARCHAR(350),
  content         TEXT,
  author          VARCHAR(80)   NOT NULL DEFAULT 'LexBharat Editorial',
  read_time       INTEGER       NOT NULL DEFAULT 5,
  icon            VARCHAR(10)   DEFAULT '⚖',
  view_count      INTEGER       NOT NULL DEFAULT 0,
  is_featured     BOOLEAN       NOT NULL DEFAULT FALSE,
  is_published    BOOLEAN       NOT NULL DEFAULT TRUE,
  published_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  search_vector   TSVECTOR GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(excerpt, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(content, '')), 'C')
  ) STORED
);

CREATE TABLE article_tags (
  article_id UUID         NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag        VARCHAR(80)  NOT NULL,
  PRIMARY KEY (article_id, tag)
);

CREATE TABLE article_related_judgments (
  article_id   UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  judgment_id  UUID NOT NULL REFERENCES judgments(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, judgment_id)
);

CREATE INDEX idx_articles_search    ON articles USING GIN (search_vector);
CREATE INDEX idx_articles_category  ON articles (category, published_at DESC) WHERE is_published = TRUE;
CREATE INDEX idx_articles_featured  ON articles (is_featured, published_at DESC) WHERE is_published = TRUE;
CREATE INDEX idx_articles_slug      ON articles (slug);

-- ─────────────────────────────────────────────────────────────────────────────
--  EVENTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TYPE event_type AS ENUM ('conf', 'webinar', 'live', 'workshop');

CREATE TABLE events (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            TEXT         NOT NULL,
  org              VARCHAR(200),
  event_type       event_type   NOT NULL DEFAULT 'conf',
  type_label       VARCHAR(30),
  detail           TEXT,
  description      TEXT,
  cpd              VARCHAR(30),
  event_date       TIMESTAMPTZ  NOT NULL,
  registration_url TEXT,
  is_published     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_date ON events (event_date) WHERE is_published = TRUE;

-- ─────────────────────────────────────────────────────────────────────────────
--  COMPLIANCE DEADLINES
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TYPE deadline_urgency AS ENUM ('urgent', 'soon', 'future');
CREATE TYPE deadline_category AS ENUM ('sebi', 'dpdp', 'mca', 'tax', 'ibbi', 'rbi', 'labour', 'other');

CREATE TABLE deadlines (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category        deadline_category  NOT NULL,
  title           TEXT               NOT NULL,
  detail          TEXT,
  urgency         deadline_urgency   NOT NULL DEFAULT 'future',
  due_date        DATE               NOT NULL,
  is_recurring    BOOLEAN            NOT NULL DEFAULT FALSE,
  recurrence_rule VARCHAR(50),
  is_active       BOOLEAN            NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deadlines_due    ON deadlines (due_date) WHERE is_active = TRUE;
CREATE INDEX idx_deadlines_cat    ON deadlines (category, due_date) WHERE is_active = TRUE;

-- ─────────────────────────────────────────────────────────────────────────────
--  ACTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE acts (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title            VARCHAR(255)  NOT NULL,
  short_title      VARCHAR(30),
  year             SMALLINT      NOT NULL,
  category         VARCHAR(50)   NOT NULL,
  india_code_url   TEXT,
  note             TEXT,
  is_featured      BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE act_sections (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  act_id      UUID         NOT NULL REFERENCES acts(id) ON DELETE CASCADE,
  section_num VARCHAR(20)  NOT NULL,
  title       VARCHAR(255) NOT NULL,
  body_text   TEXT,
  sort_order  SMALLINT     NOT NULL DEFAULT 0
);

CREATE INDEX idx_acts_category    ON acts (category, year DESC);
CREATE INDEX idx_act_sections_act ON act_sections (act_id, sort_order);

-- ─────────────────────────────────────────────────────────────────────────────
--  USER BOOKMARKS & WATCHLISTS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE user_bookmarks_judgments (
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  judgment_id UUID NOT NULL REFERENCES judgments(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, judgment_id)
);

CREATE TABLE user_bookmarks_articles (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, article_id)
);

CREATE TABLE user_watchlist (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  watch_type  VARCHAR(20)  NOT NULL CHECK (watch_type IN ('act', 'court', 'area')),
  watch_value VARCHAR(120) NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, watch_type, watch_value)
);

-- ─────────────────────────────────────────────────────────────────────────────
--  USEFUL VIEWS
-- ─────────────────────────────────────────────────────────────────────────────

-- Acts Citation Index: how many judgments cite each act reference
CREATE VIEW acts_citation_index AS
SELECT
  ja.act_ref,
  COUNT(*)             AS total_cites,
  array_agg(j.judgment_id ORDER BY j.judgment_date_iso DESC) AS judgment_ids
FROM judgment_acts ja
JOIN judgments j ON j.id = ja.judgment_id AND j.is_published = TRUE
GROUP BY ja.act_ref
ORDER BY total_cites DESC;

-- Recent featured judgments for home page
CREATE VIEW featured_judgments AS
SELECT judgment_id, court, court_name, area, judgment_date, title, citation, bench,
       significance, view_count, published_at
FROM judgments
WHERE is_featured = TRUE AND is_published = TRUE
ORDER BY judgment_date_iso DESC
LIMIT 10;

-- ─────────────────────────────────────────────────────────────────────────────
--  AUTO-UPDATE updated_at TRIGGER
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','judgments','articles','events','deadlines','acts'] LOOP
    EXECUTE format('CREATE TRIGGER trg_%s_updated BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t, t);
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────────────────────
--  SAMPLE DATA (same key records as MongoDB seed)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO judgments (judgment_id, court, court_name, area, judgment_date, judgment_date_iso, title, citation, bench, holding, significance, is_featured, view_count) VALUES
('j109', 'SC', 'Supreme Court of India', 'Constitutional', '3 Jun 2026', '2026-06-03',
 'In Re: Proportionality as Basic Structure — Full 840-Page Judgment; 9 Separate Opinions',
 'In Re: Proportionality — 2026 INSC 521',
 'Nine-Judge Constitution Bench (7:2)',
 'Full text of 26 May 2026 ruling. Nine opinions — 7 concurring, 2 dissenting. Four-limb proportionality test: (1) legitimate aim, (2) suitability, (3) necessity, (4) proportionality stricto sensu.',
 'Most cited constitutional document since Puttaswamy (2017). Establishes complete analytical framework for proportionality review.',
 TRUE, 91482),

('j102', 'SC', 'Supreme Court of India', 'Tax', '12 Jun 2026', '2026-06-12',
 'Infosys Ltd. v. Union of India — ₹32,000 Crore IGST Demand Permanently Quashed',
 'Union of India v. Infosys Limited, 2026 INSC 498',
 'Three-Judge Bench (B.R. Gavai CJ, Surya Kant, Sanjay Kumar JJ.)',
 'SC dismissed the Union''s SLP. ₹32,000 crore IGST demand permanently quashed. Branch-to-HO intra-entity services not a taxable "supply" under IGST Act S.7(4). GSTIN directed to withdraw all similar notices within 90 days.',
 'Binding precedent closing India''s largest GST dispute. Estimated ₹1.2 lakh crore industry exposure extinguished.',
 TRUE, 52390),

('j101', 'Delhi HC', 'Delhi High Court', 'Criminal', '14 Jun 2026', '2026-06-14',
 'PMLA S.45 Twin Bail Conditions Stayed — First Judicial Application of SC Proportionality Ruling',
 'Rajesh Aggarwal v. Directorate of Enforcement, 2026 SCC OnLine Del 891',
 'Division Bench (Prathiba M. Singh, Dharmesh Sharma JJ.)',
 'First post-Proportionality ruling application: stayed PMLA S.45 twin bail conditions in ₹2,400 crore ED matter. The dual requirement manifestly disproportionate to Article 21. Union filing SC urgency appeal.',
 'First judicial application of the Proportionality doctrine to a penal provision. Opens challenges to PMLA, UAPA, NDPS Act bail provisions across all High Courts.',
 TRUE, 28412);

INSERT INTO judgment_acts (judgment_id, act_ref) VALUES
((SELECT id FROM judgments WHERE judgment_id = 'j109'), 'Constitution of India Art. 13, 14, 19, 21, 368'),
((SELECT id FROM judgments WHERE judgment_id = 'j102'), 'IGST Act 2017 S.7(4)'),
((SELECT id FROM judgments WHERE judgment_id = 'j102'), 'GST Rules 2017 r.39'),
((SELECT id FROM judgments WHERE judgment_id = 'j101'), 'PMLA 2002 S.45'),
((SELECT id FROM judgments WHERE judgment_id = 'j101'), 'Constitution of India Art. 21');
