CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS whiteboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    owner_id UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS strokes (
    id SERIAL PRIMARY KEY,
    whiteboard_id UUID NOT NULL,
    user_id UUID NOT NULL,
    color VARCHAR(20),
    width INTEGER,
    path_data JSONB,
    FOREIGN KEY (whiteboard_id) REFERENCES whiteboards(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_strokes_whiteboard_id ON strokes(whiteboard_id);
