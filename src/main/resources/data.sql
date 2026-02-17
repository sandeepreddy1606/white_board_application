-- Seed a default user
INSERT INTO users (id, username, password_hash) 
VALUES ('11111111-1111-1111-1111-111111111111', 'demo_user', 'hash') 
ON CONFLICT (username) DO NOTHING;

-- Seed a default whiteboard
INSERT INTO whiteboards (id, name, owner_id) 
VALUES ('22222222-2222-2222-2222-222222222222', 'Demo Whiteboard', '11111111-1111-1111-1111-111111111111') 
ON CONFLICT (id) DO NOTHING;
