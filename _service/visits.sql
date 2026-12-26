CREATE TABLE IF NOT EXISTS site_traffic (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  visits INTEGER NOT NULL DEFAULT 0 CHECK (visits >= 0)
) STRICT;
INSERT INTO site_traffic(id) VALUES(1) ON CONFLICT(id) DO NOTHING;

-- A page keeps one random receipt for retries. Bound the history to the last 2,048 loads.
CREATE TABLE IF NOT EXISTS recent_visits (
  seq INTEGER PRIMARY KEY,
  receipt BLOB NOT NULL UNIQUE CHECK (length(receipt) = 16)
) STRICT;

CREATE TRIGGER IF NOT EXISTS count_visit AFTER INSERT ON recent_visits
BEGIN
  UPDATE site_traffic SET visits = visits + 1 WHERE id = 1;
  DELETE FROM recent_visits WHERE seq = NEW.seq - 2048;
END;
