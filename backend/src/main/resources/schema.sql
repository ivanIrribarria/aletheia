CREATE TABLE IF NOT EXISTS events (
  id BIGINT PRIMARY KEY,
  remaining INTEGER NOT NULL CHECK (remaining >= 0)
);
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES events(id),
  request_key UUID NOT NULL,
  UNIQUE (event_id, request_key)
);
INSERT INTO events VALUES (1, 1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS booking_outbox (
  booking_id UUID PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE
);
