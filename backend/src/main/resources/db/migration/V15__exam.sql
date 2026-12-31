CREATE TABLE exam_set (
    slug VARCHAR(60) PRIMARY KEY, family VARCHAR(8) NOT NULL CHECK(family IN ('TOEIC','IELTS')),
    title VARCHAR(120) NOT NULL, provider VARCHAR(120) NOT NULL, edition_year INT NOT NULL
);
CREATE TABLE exam_paper (
    id VARCHAR(80) PRIMARY KEY, set_slug VARCHAR(60) NOT NULL REFERENCES exam_set(slug),
    route VARCHAR(100) NOT NULL, title VARCHAR(140) NOT NULL, tier VARCHAR(8) NOT NULL CHECK(tier IN ('FREE','PLUS')),
    current_version INTEGER NOT NULL, UNIQUE(set_slug,route)
);
CREATE TABLE exam_revision (
    paper_id VARCHAR(80) NOT NULL REFERENCES exam_paper(id), revision INT NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP, editor_id UUID REFERENCES learner(id),
    PRIMARY KEY (paper_id,revision)
);
CREATE TABLE exam_part (
    id UUID PRIMARY KEY, paper_id VARCHAR(80) NOT NULL, revision INT NOT NULL,
    code VARCHAR(12) NOT NULL, title VARCHAR(120) NOT NULL, skill VARCHAR(12) NOT NULL CHECK(skill IN ('LISTENING','READING')),
    seq INT NOT NULL, duration_sec INT NOT NULL CHECK(duration_sec > 0),
    UNIQUE(paper_id,revision,code), UNIQUE(paper_id,revision,seq),
    FOREIGN KEY(paper_id,revision) REFERENCES exam_revision(paper_id,revision)
);
CREATE TABLE exam_stimulus (
    id UUID PRIMARY KEY, part_id UUID NOT NULL REFERENCES exam_part(id), seq INT NOT NULL,
    passage TEXT NOT NULL, audio VARCHAR(180) NOT NULL, photo VARCHAR(180) NOT NULL, UNIQUE(part_id,seq)
);
CREATE TABLE exam_question (
    id UUID PRIMARY KEY, stimulus_id UUID NOT NULL REFERENCES exam_stimulus(id), seq INT NOT NULL,
    prompt TEXT NOT NULL, word_limit INT NOT NULL DEFAULT 0,
    UNIQUE(stimulus_id,seq)
);
CREATE TABLE exam_choice (
    question_id UUID NOT NULL REFERENCES exam_question(id), seq INT NOT NULL, label TEXT NOT NULL,
    PRIMARY KEY(question_id,seq)
);
CREATE TABLE exam_key (
    question_id UUID PRIMARY KEY REFERENCES exam_question(id), accepted VARCHAR(300) NOT NULL, explanation TEXT NOT NULL
);
CREATE TABLE exam_score_map (
    paper_id VARCHAR(80) NOT NULL, revision INT NOT NULL, raw_score INT NOT NULL, display_score VARCHAR(32) NOT NULL,
    approved_by UUID REFERENCES learner(id), PRIMARY KEY(paper_id,revision,raw_score),
    FOREIGN KEY(paper_id,revision) REFERENCES exam_revision(paper_id,revision)
);
CREATE TABLE exam_run (
    id UUID PRIMARY KEY, learner_id UUID NOT NULL REFERENCES learner(id), paper_id VARCHAR(80) NOT NULL, revision INT NOT NULL,
    mode VARCHAR(10) NOT NULL CHECK(mode IN ('MOCK','PRACTICE')),
    status VARCHAR(10) NOT NULL CHECK(status IN ('ACTIVE','PAUSED','SUBMITTED')),
    version INT NOT NULL DEFAULT 0, started_at TIMESTAMP WITH TIME ZONE NOT NULL,
    deadline TIMESTAMP WITH TIME ZONE, remaining_ms BIGINT NOT NULL, client_key UUID NOT NULL,
    UNIQUE(learner_id,client_key), FOREIGN KEY(paper_id,revision) REFERENCES exam_revision(paper_id,revision)
);
CREATE INDEX exam_expiry ON exam_run(status,deadline);
CREATE INDEX exam_history ON exam_run(learner_id,started_at);
CREATE TABLE exam_run_part (
    run_id UUID NOT NULL REFERENCES exam_run(id),part_id UUID NOT NULL REFERENCES exam_part(id),PRIMARY KEY(run_id,part_id)
);
CREATE TABLE exam_answer (
    run_id UUID NOT NULL REFERENCES exam_run(id), question_id UUID NOT NULL REFERENCES exam_question(id),
    response VARCHAR(300) NOT NULL, flagged BOOLEAN NOT NULL, version INT NOT NULL,
    PRIMARY KEY(run_id,question_id)
);
CREATE TABLE exam_transition (
    run_id UUID NOT NULL REFERENCES exam_run(id), client_key UUID NOT NULL, action_name VARCHAR(12) NOT NULL,
    base_version INT NOT NULL, PRIMARY KEY(run_id,client_key)
);
CREATE TABLE exam_result (
    run_id UUID PRIMARY KEY REFERENCES exam_run(id), submitted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    reason VARCHAR(12) NOT NULL, raw_score INT NOT NULL, total INT NOT NULL, scale VARCHAR(32)
);
