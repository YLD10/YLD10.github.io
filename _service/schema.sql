CREATE TABLE IF NOT EXISTS votes (
  voter BLOB PRIMARY KEY CHECK(length(voter) = 32),
  choice TEXT NOT NULL CHECK(choice IN ('Good','SoSo','Fuck'))
) STRICT, WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS totals (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  revision INTEGER NOT NULL DEFAULT 0,
  good INTEGER NOT NULL DEFAULT 0 CHECK(good >= 0),
  soso INTEGER NOT NULL DEFAULT 0 CHECK(soso >= 0),
  fuck INTEGER NOT NULL DEFAULT 0 CHECK(fuck >= 0)
) STRICT;
INSERT INTO totals(id) VALUES(1) ON CONFLICT(id) DO NOTHING;

CREATE TRIGGER IF NOT EXISTS count_vote AFTER INSERT ON votes
BEGIN
  UPDATE totals SET
    revision = revision + 1,
    good = good + (NEW.choice = 'Good'),
    soso = soso + (NEW.choice = 'SoSo'),
    fuck = fuck + (NEW.choice = 'Fuck')
  WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS change_vote AFTER UPDATE OF choice ON votes
WHEN NEW.choice IS NOT OLD.choice
BEGIN
  UPDATE totals SET
    revision = revision + 1,
    good = good + (NEW.choice = 'Good') - (OLD.choice = 'Good'),
    soso = soso + (NEW.choice = 'SoSo') - (OLD.choice = 'SoSo'),
    fuck = fuck + (NEW.choice = 'Fuck') - (OLD.choice = 'Fuck')
  WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS remove_vote AFTER DELETE ON votes
BEGIN
  UPDATE totals SET
    revision = revision + 1,
    good = good - (OLD.choice = 'Good'),
    soso = soso - (OLD.choice = 'SoSo'),
    fuck = fuck - (OLD.choice = 'Fuck')
  WHERE id = 1;
END;
