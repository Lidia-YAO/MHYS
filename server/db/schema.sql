CREATE TABLE IF NOT EXISTS hexagrams (
    id          INTEGER PRIMARY KEY,
    name        TEXT UNIQUE NOT NULL,
    upper_id    INTEGER NOT NULL,
    lower_id    INTEGER NOT NULL,
    judgment    TEXT NOT NULL,
    tuan        TEXT NOT NULL,
    image       TEXT NOT NULL,
    keywords    TEXT NOT NULL,
    theme       TEXT NOT NULL,
    advice      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lines (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    hexagram_id INTEGER NOT NULL REFERENCES hexagrams(id),
    position    INTEGER NOT NULL CHECK(position BETWEEN 1 AND 6),
    line_text   TEXT NOT NULL,
    xiaoxiang   TEXT NOT NULL,
    UNIQUE(hexagram_id, position)
);

CREATE INDEX IF NOT EXISTS idx_lines_hexagram ON lines(hexagram_id);
