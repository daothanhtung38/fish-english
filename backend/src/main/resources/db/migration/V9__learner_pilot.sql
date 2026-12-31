ALTER TABLE identity ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE spring_session ALTER COLUMN principal_name TYPE VARCHAR(254);
CREATE TABLE account_challenge (
  learner_id UUID NOT NULL REFERENCES learner(id),
  purpose VARCHAR(12) NOT NULL CHECK(purpose IN ('VERIFY','RESET')),
  proof VARCHAR(255) NOT NULL UNIQUE,
  issued_at TIMESTAMP WITH TIME ZONE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  failures INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(learner_id,purpose)
);
CREATE INDEX challenge_expiry ON account_challenge(expires_at);
CREATE TABLE pilot_feedback (
  id UUID PRIMARY KEY,
  learner_id UUID REFERENCES learner(id),
  contact_email VARCHAR(254),
  category VARCHAR(16) NOT NULL CHECK(category IN ('REVIEW','BUG','ACCOUNT','LESSON','PRIVACY','OTHER')),
  body VARCHAR(2000) NOT NULL,
  stars INTEGER,
  shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((category='REVIEW' AND learner_id IS NOT NULL AND stars IS NOT NULL AND stars BETWEEN 1 AND 5 AND contact_email IS NULL)
      OR (category<>'REVIEW' AND contact_email IS NOT NULL AND stars IS NULL AND NOT shared))
);
CREATE INDEX pilot_feedback_created ON pilot_feedback(created_at);
CREATE TABLE pilot_step (
  learner_id UUID NOT NULL REFERENCES learner(id),
  step VARCHAR(18) NOT NULL CHECK (step IN ('RECORDED','GUIDE_CLOSED')),
  marked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(learner_id,step)
);
