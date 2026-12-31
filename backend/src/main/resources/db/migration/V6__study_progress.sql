-- V5 constrained every row to dictation with a database-generated constraint name.
-- Copy values before replacing that column so H2 and PostgreSQL keep the same sessions.
ALTER TABLE study_session ADD COLUMN practice_mode VARCHAR(20);
UPDATE study_session SET practice_mode=mode;
ALTER TABLE study_session ALTER COLUMN practice_mode SET NOT NULL;
DROP INDEX ix_study_resume;
ALTER TABLE study_session DROP COLUMN mode;
ALTER TABLE study_session RENAME COLUMN practice_mode TO mode;
ALTER TABLE study_session ADD CONSTRAINT ck_study_mode CHECK(mode IN ('dictation','shadowing'));
CREATE INDEX ix_study_resume ON study_session(learner_id,mode,created_at);

ALTER TABLE segment_completion ALTER COLUMN first_attempt_id DROP NOT NULL;
ALTER TABLE segment_completion ADD CONSTRAINT ck_completion_source CHECK (
  (mode='dictation' AND first_attempt_id IS NOT NULL)
  OR (mode='shadowing' AND first_attempt_id IS NULL)
);
CREATE INDEX ix_completion_date ON segment_completion(learner_id,completed_at);
CREATE TABLE shadow_practice (
  session_id UUID NOT NULL,
  revision_id UUID NOT NULL,
  segment_id UUID NOT NULL,
  PRIMARY KEY(session_id,segment_id),
  FOREIGN KEY(session_id,revision_id) REFERENCES study_session(id,revision_id),
  FOREIGN KEY(segment_id,revision_id) REFERENCES catalog_segment(id,revision_id)
);
ALTER TABLE study_note ADD COLUMN version BIGINT NOT NULL DEFAULT 1;
CREATE TABLE playback_setting (
  learner_id UUID PRIMARY KEY REFERENCES learner(id),
  speed DECIMAL(3,2) NOT NULL CHECK(speed IN (0.5,0.75,1,1.25,1.5,1.75,2)),
  playback VARCHAR(12) NOT NULL CHECK(playback IN ('sentence','loop','continuous')),
  translation BOOLEAN NOT NULL
);
-- Immutable UTC intervals. First completions in segment_completion are the XP events.
CREATE TABLE study_activity (
  learner_id UUID NOT NULL REFERENCES learner(id),
  event_id UUID NOT NULL,
  session_id UUID NOT NULL REFERENCES study_session(id),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE NOT NULL,
  zone_id VARCHAR(80) NOT NULL,
  PRIMARY KEY(learner_id,event_id),
  CHECK (ended_at > started_at)
);
CREATE INDEX ix_activity_time ON study_activity(learner_id,ended_at);
CREATE TABLE study_day_stat (
  learner_id UUID NOT NULL REFERENCES learner(id),
  zone_id VARCHAR(80) NOT NULL,
  local_date DATE NOT NULL,
  active_ms BIGINT NOT NULL,
  PRIMARY KEY(learner_id,zone_id,local_date)
);
CREATE TABLE study_milestone (
  learner_id UUID NOT NULL REFERENCES learner(id),
  local_date DATE NOT NULL,
  kind VARCHAR(24) NOT NULL,
  goal_minutes INTEGER NOT NULL,
  reached_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(learner_id,local_date,kind)
);
