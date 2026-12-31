CREATE TABLE grammar_point (
    slug VARCHAR(80) PRIMARY KEY, title VARCHAR(160) NOT NULL, subtitle VARCHAR(160) NOT NULL,
    cefr CHAR(2) NOT NULL, seq INTEGER NOT NULL UNIQUE, exam_tag VARCHAR(20) NOT NULL,
    related VARCHAR(80) REFERENCES grammar_point(slug)
);
CREATE TABLE grammar_block (
    point_slug VARCHAR(80) REFERENCES grammar_point(slug), seq INTEGER NOT NULL,
    heading VARCHAR(120) NOT NULL, body TEXT NOT NULL, example TEXT NOT NULL,
    PRIMARY KEY (point_slug,seq)
);
CREATE TABLE reading_channel (
    slug VARCHAR(80) PRIMARY KEY, title VARCHAR(160) NOT NULL, summary VARCHAR(400) NOT NULL, cover VARCHAR(100) NOT NULL
);
CREATE TABLE reading_work (
    slug VARCHAR(80) PRIMARY KEY, channel_slug VARCHAR(80) NOT NULL REFERENCES reading_channel(slug),
    kind VARCHAR(15) NOT NULL CHECK (kind IN ('STORY','PODCAST')), title VARCHAR(160) NOT NULL,
    cefr CHAR(2) NOT NULL, cover VARCHAR(100) NOT NULL, point_slug VARCHAR(80) REFERENCES grammar_point(slug)
);
CREATE TABLE reading_edition (
    id VARCHAR(100) PRIMARY KEY, work_slug VARCHAR(80) NOT NULL REFERENCES reading_work(slug),
    edition_no INTEGER NOT NULL, audio_file VARCHAR(100) NOT NULL, duration_ms INTEGER NOT NULL CHECK (duration_ms>0),
    released_at TIMESTAMP WITH TIME ZONE NOT NULL, withdrawn_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(work_slug,edition_no)
);
CREATE TABLE reading_paragraph (
    edition_id VARCHAR(100) REFERENCES reading_edition(id), seq INTEGER NOT NULL,
    start_ms INTEGER NOT NULL, end_ms INTEGER NOT NULL CHECK (end_ms>start_ms),
    original_text TEXT NOT NULL, translation TEXT NOT NULL, PRIMARY KEY(edition_id,seq)
);
CREATE TABLE reading_bookmark (
    learner_id UUID REFERENCES learner(id), edition_id VARCHAR(100) REFERENCES reading_edition(id),
    paragraph_id INTEGER NOT NULL, position_ms INTEGER NOT NULL, version BIGINT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(learner_id,edition_id), FOREIGN KEY(edition_id,paragraph_id) REFERENCES reading_paragraph(edition_id,seq)
);
CREATE TABLE lesson_exercise (
    id VARCHAR(120) PRIMARY KEY, point_slug VARCHAR(80) REFERENCES grammar_point(slug),
    edition_id VARCHAR(100) REFERENCES reading_edition(id), seq INTEGER NOT NULL,
    kind VARCHAR(12) NOT NULL CHECK(kind IN ('CHOICE','FILL','ORDER','ERROR')),
    prompt TEXT NOT NULL, options_json TEXT NOT NULL, accepted VARCHAR(240) NOT NULL, explanation TEXT NOT NULL,
    CHECK ((point_slug IS NULL) <> (edition_id IS NULL)), UNIQUE(point_slug,seq), UNIQUE(edition_id,seq)
);
CREATE TABLE exercise_attempt (
    learner_id UUID REFERENCES learner(id), client_key UUID NOT NULL, exercise_id VARCHAR(120) NOT NULL REFERENCES lesson_exercise(id),
    response VARCHAR(300) NOT NULL, correct BOOLEAN NOT NULL, receipt TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(learner_id,client_key)
);
CREATE INDEX ix_exercise_correct ON exercise_attempt(learner_id,exercise_id,correct);

CREATE TABLE editorial_contributor (
    slug VARCHAR(80) PRIMARY KEY, name VARCHAR(150) NOT NULL, duty VARCHAR(50) NOT NULL, bio TEXT NOT NULL
);
CREATE TABLE editorial_article (
    slug VARCHAR(80) NOT NULL, revision INTEGER NOT NULL, locale VARCHAR(10) NOT NULL DEFAULT 'vi',
    headline VARCHAR(160) NOT NULL, category VARCHAR(100) NOT NULL, author VARCHAR(80) NOT NULL REFERENCES editorial_contributor(slug),
    body TEXT NOT NULL, audience VARCHAR(10) NOT NULL CHECK(audience IN ('PUBLIC','MEMBERS')),
    state VARCHAR(20) NOT NULL CHECK(state IN ('DRAFT','REVIEW','APPROVED','RELEASED','WITHDRAWN')),
    published_at TIMESTAMP WITH TIME ZONE, creator UUID REFERENCES learner(id),
    PRIMARY KEY(slug,revision)
);
CREATE TABLE editorial_faq (
    seq INTEGER PRIMARY KEY, question VARCHAR(240) NOT NULL, answer TEXT NOT NULL
);
CREATE TABLE editorial_audit (
    id UUID PRIMARY KEY, target VARCHAR(100) NOT NULL, revision INTEGER NOT NULL,
    action VARCHAR(20) NOT NULL, actor_id UUID NOT NULL REFERENCES learner(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE personal_lesson (
    learner_id UUID REFERENCES learner(id), lesson_slug VARCHAR(120) NOT NULL REFERENCES catalog_lesson(slug),
    revision_id UUID NOT NULL REFERENCES catalog_revision(id), subtitles TEXT NOT NULL, version BIGINT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(learner_id,lesson_slug)
);
