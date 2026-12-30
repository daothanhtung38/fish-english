CREATE TABLE catalog_topic (
    id UUID PRIMARY KEY, slug VARCHAR(100) NOT NULL UNIQUE, title VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL DEFAULT ''
);
CREATE TABLE catalog_tag (
    id UUID PRIMARY KEY, slug VARCHAR(100) NOT NULL UNIQUE, title VARCHAR(100) NOT NULL,
    description VARCHAR(500) NOT NULL DEFAULT ''
);
CREATE TABLE catalog_lesson (
    id UUID PRIMARY KEY, slug VARCHAR(120) NOT NULL UNIQUE,
    created_by UUID REFERENCES learner(id), created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE, version BIGINT NOT NULL DEFAULT 0,
    published_revision_id UUID
);
CREATE TABLE catalog_media (
    id UUID PRIMARY KEY, kind VARCHAR(10) NOT NULL CHECK(kind IN ('audio','video')),
    url VARCHAR(2000) NOT NULL, duration_ms INTEGER NOT NULL CHECK(duration_ms >= 0),
    source_note VARCHAR(1500) NOT NULL
);
CREATE TABLE catalog_revision (
    id UUID PRIMARY KEY, lesson_id UUID NOT NULL REFERENCES catalog_lesson(id),
    revision_no INTEGER NOT NULL, title VARCHAR(160) NOT NULL, summary VARCHAR(1200) NOT NULL,
    cefr VARCHAR(2) NOT NULL CHECK(cefr IN ('A1','A2','B1','B2','C1','C2')),
    tier VARCHAR(10) NOT NULL CHECK(tier IN ('FREE','PLUS')), cover_url VARCHAR(2000) NOT NULL,
    media_id UUID NOT NULL UNIQUE REFERENCES catalog_media(id),
    dictation BOOLEAN NOT NULL, shadowing BOOLEAN NOT NULL,
    status VARCHAR(12) NOT NULL CHECK(status IN ('DRAFT','PUBLISHED')),
    draft_slot INTEGER CHECK(draft_slot = 1), version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, published_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(lesson_id, revision_no), UNIQUE(lesson_id, draft_slot)
);
ALTER TABLE catalog_lesson ADD CONSTRAINT fk_published_revision FOREIGN KEY(published_revision_id) REFERENCES catalog_revision(id);
CREATE TABLE catalog_segment (
    id UUID PRIMARY KEY, revision_id UUID NOT NULL REFERENCES catalog_revision(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL CHECK(seq > 0), start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL,
    text_en VARCHAR(3000) NOT NULL, speaker VARCHAR(100) NOT NULL DEFAULT '',
    UNIQUE(revision_id,seq)
);
CREATE TABLE catalog_translation (
    segment_id UUID NOT NULL REFERENCES catalog_segment(id) ON DELETE CASCADE,
    locale VARCHAR(10) NOT NULL, body VARCHAR(3000) NOT NULL,
    PRIMARY KEY(segment_id,locale)
);
CREATE TABLE catalog_revision_topic (
    revision_id UUID NOT NULL REFERENCES catalog_revision(id) ON DELETE CASCADE,
    topic_id UUID NOT NULL REFERENCES catalog_topic(id), PRIMARY KEY(revision_id,topic_id)
);
CREATE TABLE catalog_revision_tag (
    revision_id UUID NOT NULL REFERENCES catalog_revision(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES catalog_tag(id), PRIMARY KEY(revision_id,tag_id)
);
CREATE INDEX ix_catalog_revision_lesson ON catalog_revision(lesson_id,status);
CREATE INDEX ix_catalog_segment_revision ON catalog_segment(revision_id,seq);
CREATE INDEX ix_catalog_lesson_live ON catalog_lesson(archived,published_revision_id);
