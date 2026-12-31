CREATE TABLE assessment_rubric (
    version VARCHAR(64) PRIMARY KEY,
    mode VARCHAR(20) NOT NULL,
    dimensions TEXT NOT NULL,
    scale_max INTEGER NOT NULL CHECK (scale_max>0)
);
CREATE TABLE writing_prompt (
    id VARCHAR(96) PRIMARY KEY, owner_id UUID REFERENCES learner(id),
    mode VARCHAR(20) NOT NULL CHECK(mode IN ('SENTENCE','PARAGRAPH','EMAIL','IELTS')),
    title VARCHAR(200) NOT NULL, source_locale VARCHAR(10) NOT NULL,
    cefr VARCHAR(2) NOT NULL, topic VARCHAR(100) NOT NULL, task_type VARCHAR(60) NOT NULL,
    band VARCHAR(20) NOT NULL, tone VARCHAR(100) NOT NULL, target_words INTEGER NOT NULL,
    instructions TEXT NOT NULL, requirements TEXT NOT NULL, rubric_version VARCHAR(64) NOT NULL REFERENCES assessment_rubric(version)
);
CREATE TABLE prompt_part (
    prompt_id VARCHAR(96) REFERENCES writing_prompt(id), section_id VARCHAR(32) NOT NULL,
    seq INTEGER NOT NULL, source_text TEXT NOT NULL, hint_one TEXT NOT NULL, hint_two TEXT NOT NULL,
    reference_text TEXT NOT NULL, PRIMARY KEY(prompt_id,section_id), UNIQUE(prompt_id,seq)
);
CREATE TABLE writing_draft (
    learner_id UUID REFERENCES learner(id), prompt_id VARCHAR(96) REFERENCES writing_prompt(id),
    revision INTEGER NOT NULL CHECK (revision>0), section_id VARCHAR(32) NOT NULL,
    body TEXT NOT NULL, word_count INTEGER NOT NULL, updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(learner_id,prompt_id,revision),
    FOREIGN KEY(prompt_id,section_id) REFERENCES prompt_part(prompt_id,section_id)
);
CREATE TABLE writing_submission (
    id UUID PRIMARY KEY, learner_id UUID NOT NULL, prompt_id VARCHAR(96) NOT NULL, draft_revision INTEGER NOT NULL,
    parent_id UUID REFERENCES writing_submission(id), hint_ids TEXT NOT NULL,
    body TEXT NOT NULL, word_count INTEGER NOT NULL, created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(learner_id,prompt_id,draft_revision) REFERENCES writing_draft(learner_id,prompt_id,revision)
);
CREATE TABLE speech_recording (
    id UUID PRIMARY KEY, learner_id UUID NOT NULL REFERENCES learner(id),
    session_id UUID NOT NULL REFERENCES study_session(id), segment_id UUID NOT NULL REFERENCES catalog_segment(id),
    client_key UUID NOT NULL, duration_ms INTEGER NOT NULL, wav BYTEA,
    consent_at TIMESTAMP WITH TIME ZONE NOT NULL, expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    removed_at TIMESTAMP WITH TIME ZONE, UNIQUE(learner_id,client_key)
);
CREATE TABLE lesson_import (
    id UUID PRIMARY KEY, learner_id UUID NOT NULL REFERENCES learner(id),
    source_ref VARCHAR(200) NOT NULL, revision_id UUID REFERENCES catalog_revision(id),
    title VARCHAR(160) NOT NULL, visibility VARCHAR(10) NOT NULL CHECK(visibility IN ('PRIVATE','COMMUNITY')),
    transcript TEXT NOT NULL, subtitles TEXT, version INTEGER NOT NULL DEFAULT 0,
    consent_at TIMESTAMP WITH TIME ZONE NOT NULL, published_at TIMESTAMP WITH TIME ZONE
);
CREATE TABLE rubric_review (
    rubric_version VARCHAR(64) REFERENCES assessment_rubric(version), provider_version VARCHAR(60),
    reviewer UUID NOT NULL REFERENCES learner(id), comparisons TEXT NOT NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE NOT NULL, PRIMARY KEY(rubric_version,provider_version)
);
CREATE TABLE learning_job (
    id UUID PRIMARY KEY, learner_id UUID NOT NULL REFERENCES learner(id),
    client_key UUID NOT NULL, request_data TEXT NOT NULL,
    kind VARCHAR(12) NOT NULL CHECK(kind IN ('WRITING','SPEECH','IMPORT')),
    submission_id UUID REFERENCES writing_submission(id), recording_id UUID REFERENCES speech_recording(id),
    import_id UUID REFERENCES lesson_import(id),
    rubric_version VARCHAR(64) NOT NULL REFERENCES assessment_rubric(version),
    provider_version VARCHAR(60) NOT NULL, quota_day DATE NOT NULL, charged BOOLEAN NOT NULL DEFAULT TRUE,
    state VARCHAR(16) NOT NULL CHECK (state IN ('QUEUED','RUNNING','SUCCEEDED','FAILED','CANCELLED')),
    stage VARCHAR(40) NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, available_at TIMESTAMP WITH TIME ZONE NOT NULL,
    lease_until TIMESTAMP WITH TIME ZONE, result_data TEXT, error_code VARCHAR(64), retryable BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(learner_id,client_key),
    CHECK ((kind='WRITING' AND submission_id IS NOT NULL AND recording_id IS NULL AND import_id IS NULL)
        OR (kind='SPEECH' AND submission_id IS NULL AND recording_id IS NOT NULL AND import_id IS NULL)
        OR (kind='IMPORT' AND submission_id IS NULL AND recording_id IS NULL AND import_id IS NOT NULL))
);
CREATE INDEX ix_learning_worker ON learning_job(state,available_at,lease_until);
CREATE INDEX ix_learning_quota ON learning_job(learner_id,quota_day,charged);
CREATE INDEX ix_speech_expiry ON speech_recording(removed_at,expires_at);
CREATE UNIQUE INDEX uq_job_recording ON learning_job(recording_id);
CREATE UNIQUE INDEX uq_job_submission ON learning_job(submission_id);
CREATE UNIQUE INDEX uq_job_import ON learning_job(import_id);
