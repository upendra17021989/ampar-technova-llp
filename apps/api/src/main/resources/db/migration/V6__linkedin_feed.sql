CREATE TABLE linkedin_feed (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    revision BIGINT NOT NULL,
    posts TEXT NOT NULL
);

INSERT INTO linkedin_feed (id, revision, posts) VALUES (1, 0, '[
    {"urn":"urn:li:share:7532077493080649728","title":"Embedded LinkedIn post","height":668,"collapsed":true,"visible":true},
    {"urn":"urn:li:share:7526247312067653632","title":"Embedded LinkedIn post 2","height":591,"collapsed":true,"visible":true},
    {"urn":"urn:li:share:7515705708143730688","title":"Embedded LinkedIn post 3","height":668,"collapsed":true,"visible":true}
]');
