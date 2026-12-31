CREATE TABLE lex_entry (
    id UUID PRIMARY KEY,
    lemma VARCHAR(120) NOT NULL,
    owner_id UUID REFERENCES learner(id)
);
CREATE INDEX ix_lex_lookup ON lex_entry(lemma,owner_id);
CREATE TABLE lex_pronunciation (
    entry_id UUID NOT NULL REFERENCES lex_entry(id),
    accent VARCHAR(8) NOT NULL,
    ipa VARCHAR(120) NOT NULL,
    audio_url VARCHAR(512),
    PRIMARY KEY(entry_id,accent)
);
CREATE TABLE lex_sense (
    id UUID PRIMARY KEY,
    entry_id UUID NOT NULL REFERENCES lex_entry(id),
    part_of_speech VARCHAR(50) NOT NULL,
    locale VARCHAR(10) NOT NULL DEFAULT 'vi',
    gloss VARCHAR(500) NOT NULL,
    definition VARCHAR(500) NOT NULL DEFAULT '',
    source VARCHAR(120) NOT NULL,
    UNIQUE(entry_id,locale,gloss)
);
CREATE TABLE lex_usage (
    sense_id UUID NOT NULL REFERENCES lex_sense(id),
    order_no INTEGER NOT NULL,
    example VARCHAR(1000) NOT NULL,
    PRIMARY KEY(sense_id,order_no)
);
CREATE TABLE deck (
    id UUID PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    owner_id UUID REFERENCES learner(id),
    visibility VARCHAR(12) NOT NULL CHECK(visibility IN ('OFFICIAL','COMMUNITY','PRIVATE')),
    title VARCHAR(100) NOT NULL,
    tag VARCHAR(40) NOT NULL,
    level VARCHAR(2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK(visibility <> 'PRIVATE' OR owner_id IS NOT NULL)
);
CREATE TABLE deck_group (
    id UUID PRIMARY KEY,
    deck_id UUID NOT NULL REFERENCES deck(id),
    title VARCHAR(100) NOT NULL,
    order_no INTEGER NOT NULL,
    UNIQUE(deck_id,order_no),
    UNIQUE(deck_id,id)
);
CREATE TABLE deck_card (
    deck_id UUID NOT NULL,
    group_id UUID NOT NULL,
    order_no INTEGER NOT NULL,
    sense_id UUID NOT NULL REFERENCES lex_sense(id),
    FOREIGN KEY(deck_id,group_id) REFERENCES deck_group(deck_id,id),
    PRIMARY KEY(deck_id,sense_id),
    UNIQUE(group_id,order_no)
);
CREATE TABLE saved_item (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES learner(id),
    sense_id UUID NOT NULL REFERENCES lex_sense(id),
    note VARCHAR(1000) NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    UNIQUE(user_id,sense_id),
    UNIQUE(user_id,id)
);
CREATE TABLE saved_context (
    item_id UUID NOT NULL REFERENCES saved_item(id),
    segment_id UUID NOT NULL REFERENCES catalog_segment(id),
    token_no INTEGER NOT NULL CHECK(token_no>=0),
    excerpt VARCHAR(3000) NOT NULL,
    PRIMARY KEY(item_id,segment_id,token_no)
);
CREATE TABLE review_card (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    kind VARCHAR(20) NOT NULL CHECK(kind='VOCABULARY'),
    target_id UUID NOT NULL,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    interval_minutes INTEGER NOT NULL DEFAULT 0 CHECK(interval_minutes>=0),
    lapses INTEGER NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    FOREIGN KEY(user_id,target_id) REFERENCES saved_item(user_id,id),
    UNIQUE(user_id,kind,target_id),
    UNIQUE(user_id,id)
);
CREATE INDEX ix_review_due ON review_card(user_id,due_at,id);
CREATE TABLE review_event (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    card_id UUID NOT NULL,
    client_key VARCHAR(100) NOT NULL,
    previous_version BIGINT NOT NULL,
    previous_due TIMESTAMP WITH TIME ZONE NOT NULL,
    rating VARCHAR(8) NOT NULL CHECK(rating IN ('HARD','NORMAL','EASY')),
    reviewed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    next_due TIMESTAMP WITH TIME ZONE NOT NULL,
    interval_minutes INTEGER NOT NULL,
    lapses INTEGER NOT NULL,
    algorithm VARCHAR(20) NOT NULL,
    FOREIGN KEY(user_id,card_id) REFERENCES review_card(user_id,id),
    UNIQUE(user_id,client_key),
    UNIQUE(card_id,previous_version)
);
