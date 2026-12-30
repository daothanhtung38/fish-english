CREATE TABLE learner (
    id UUID PRIMARY KEY,
    display_name VARCHAR(80) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('LEARNER', 'EDITOR', 'ADMIN')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE TABLE identity (
    id UUID PRIMARY KEY,
    learner_id UUID NOT NULL UNIQUE REFERENCES learner(id),
    provider VARCHAR(30) NOT NULL,
    subject VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    CONSTRAINT uk_identity_provider_subject UNIQUE (provider, subject)
);
CREATE TABLE preference (
    learner_id UUID PRIMARY KEY REFERENCES learner(id),
    locale VARCHAR(10) NOT NULL DEFAULT 'vi',
    translation_locale VARCHAR(10) NOT NULL DEFAULT 'vi',
    timezone VARCHAR(80) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    cefr VARCHAR(2) NOT NULL DEFAULT 'A2',
    goal VARCHAR(30) NOT NULL DEFAULT 'COMMUNICATION',
    daily_minutes INTEGER NOT NULL DEFAULT 20 CHECK (daily_minutes IN (10,15,20,30,45,60)),
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
