-- Tab Files — esquema consolidado do banco (idempotente).
-- Pode ser executado quantas vezes for necessário, tanto em um banco novo quanto
-- em um banco já criado nas etapas anteriores: nada é apagado nem sobrescrito.
-- A API executa este arquivo automaticamente ao iniciar (AUTO_MIGRATE=false desativa).
-- O nome do banco continua "riffly" (nome original do projeto) para não quebrar
-- instalações existentes; ele pode ser alterado em DB_NAME no arquivo .env.

CREATE TABLE IF NOT EXISTS artists (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS songs (
    id         SERIAL PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    artist_id  INTEGER NOT NULL REFERENCES artists(id)
);

-- Colunas adicionadas ao longo das etapas (07 e 08).
ALTER TABLE songs
    ADD COLUMN IF NOT EXISTS album        VARCHAR(255),
    ADD COLUMN IF NOT EXISTS tuning       VARCHAR(255),
    ADD COLUMN IF NOT EXISTS instrument   VARCHAR(255),
    ADD COLUMN IF NOT EXISTS status       VARCHAR(255) DEFAULT 'Não iniciada',
    ADD COLUMN IF NOT EXISTS genre        VARCHAR(255),
    ADD COLUMN IF NOT EXISTS difficulty   VARCHAR(255),
    ADD COLUMN IF NOT EXISTS link         TEXT,
    ADD COLUMN IF NOT EXISTS observations TEXT,
    ADD COLUMN IF NOT EXISTS tags         JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS sources      JSONB NOT NULL DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS artwork_url  TEXT,
    ADD COLUMN IF NOT EXISTS tuning_notes JSONB,
    ADD COLUMN IF NOT EXISTS created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE songs ALTER COLUMN status SET DEFAULT 'Não iniciada';

-- Bancos criados manualmente podem ter colunas de texto curtas demais
-- (ex.: VARCHAR(20)). Amplia apenas as que forem menores que 255.
DO $$
DECLARE coluna TEXT;
BEGIN
    FOREACH coluna IN ARRAY ARRAY['title','album','tuning','instrument','status','genre','difficulty'] LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = current_schema() AND table_name = 'songs'
              AND column_name = coluna
              AND character_maximum_length IS NOT NULL
              AND character_maximum_length < 255
        ) THEN
            EXECUTE format('ALTER TABLE songs ALTER COLUMN %I TYPE VARCHAR(255)', coluna);
        END IF;
    END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_songs_artist_id ON songs(artist_id);
CREATE INDEX IF NOT EXISTS idx_songs_title ON songs(title);
