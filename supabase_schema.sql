-- =============================================
-- SYSTÈME DE GESTION DU TRANSPORT UNIVERSITAIRE
-- USTHB — 2ème Année Ingéniorat 2025-2026
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLE: stations
-- =============================================
CREATE TABLE stations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL,
  address       TEXT,
  latitude      DECIMAL(10, 7),
  longitude     DECIMAL(10, 7),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: lines
-- =============================================
CREATE TABLE lines (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          TEXT NOT NULL UNIQUE,
  description   TEXT,
  origin        TEXT NOT NULL,
  destination   TEXT NOT NULL,
  active        BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: line_stations (many-to-many: line <-> station)
-- =============================================
CREATE TABLE line_stations (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  line_id       UUID NOT NULL REFERENCES lines(id) ON DELETE CASCADE,
  station_id    UUID NOT NULL REFERENCES stations(id) ON DELETE CASCADE,
  stop_order    INTEGER NOT NULL,
  UNIQUE(line_id, station_id),
  UNIQUE(line_id, stop_order)
);

-- =============================================
-- TABLE: buses
-- =============================================
CREATE TABLE buses (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  plate_number  TEXT NOT NULL UNIQUE,
  capacity      INTEGER NOT NULL CHECK (capacity > 0),
  model         TEXT,
  status        TEXT DEFAULT 'actif' CHECK (status IN ('actif', 'maintenance', 'inactif')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: bus_line_assignments (bus assigned to a line for a period)
-- =============================================
CREATE TABLE bus_line_assignments (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  bus_id        UUID NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
  line_id       UUID NOT NULL REFERENCES lines(id) ON DELETE CASCADE,
  start_date    DATE NOT NULL,
  end_date      DATE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: schedules (departure times per line per day)
-- =============================================
CREATE TABLE schedules (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  line_id         UUID NOT NULL REFERENCES lines(id) ON DELETE CASCADE,
  departure_time  TIME NOT NULL,
  day_of_week     TEXT NOT NULL CHECK (day_of_week IN ('Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: students
-- =============================================
CREATE TABLE students (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name      TEXT NOT NULL,
  last_name       TEXT NOT NULL,
  student_number  TEXT NOT NULL UNIQUE,
  email           TEXT,
  line_id         UUID REFERENCES lines(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- TABLE: student_line_history (history of line changes)
-- =============================================
CREATE TABLE student_line_history (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id    UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  line_id       UUID NOT NULL REFERENCES lines(id) ON DELETE CASCADE,
  assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  left_at       TIMESTAMPTZ
);

-- =============================================
-- TABLE: trips (a bus on a line at a given time)
-- =============================================
CREATE TABLE trips (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  line_id         UUID NOT NULL REFERENCES lines(id) ON DELETE CASCADE,
  bus_id          UUID NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
  schedule_id     UUID REFERENCES schedules(id) ON DELETE SET NULL,
  trip_date       DATE NOT NULL,
  delayed         BOOLEAN DEFAULT FALSE,
  delay_minutes   INTEGER DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX idx_students_line_id ON students(line_id);
CREATE INDEX idx_trips_line_id ON trips(line_id);
CREATE INDEX idx_trips_bus_id ON trips(bus_id);
CREATE INDEX idx_trips_trip_date ON trips(trip_date);
CREATE INDEX idx_bus_line_assignments_bus_id ON bus_line_assignments(bus_id);
CREATE INDEX idx_bus_line_assignments_line_id ON bus_line_assignments(line_id);
CREATE INDEX idx_student_line_history_student_id ON student_line_history(student_id);

-- =============================================
-- TRIGGER: auto-insert history when student line changes
-- =============================================
CREATE OR REPLACE FUNCTION track_student_line_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Close old history record if line changed
  IF OLD.line_id IS DISTINCT FROM NEW.line_id THEN
    UPDATE student_line_history
    SET left_at = NOW()
    WHERE student_id = NEW.id AND left_at IS NULL;

    -- Insert new history record
    IF NEW.line_id IS NOT NULL THEN
      INSERT INTO student_line_history (student_id, line_id, assigned_at)
      VALUES (NEW.id, NEW.line_id, NOW());
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER student_line_change_trigger
AFTER UPDATE OF line_id ON students
FOR EACH ROW
EXECUTE FUNCTION track_student_line_change();

-- =============================================
-- SAMPLE DATA (optional — uncomment to use)
-- =============================================

-- INSERT INTO stations (name, address) VALUES
--   ('USTHB — Entrée principale', 'Bab Ezzouar, Alger'),
--   ('Bab Ezzouar', 'Bab Ezzouar, Alger'),
--   ('El Harrach Centre', 'El Harrach, Alger'),
--   ('Hussein Dey', 'Hussein Dey, Alger'),
--   ('Kouba', 'Kouba, Alger'),
--   ('Ben Aknoun', 'Ben Aknoun, Alger'),
--   ('Hydra', 'Hydra, Alger');

-- INSERT INTO lines (name, description, origin, destination) VALUES
--   ('Ligne 1 — Est', 'Dessert les quartiers Est', 'El Harrach', 'USTHB'),
--   ('Ligne 2 — Ouest', 'Dessert les quartiers Ouest', 'Ben Aknoun', 'USTHB'),
--   ('Ligne 3 — Centre', 'Dessert le centre-ville', 'Hussein Dey', 'USTHB');

-- INSERT INTO buses (plate_number, capacity, model, status) VALUES
--   ('16-001-234-5', 55, 'Mercedes Sprinter', 'actif'),
--   ('16-002-567-8', 45, 'Iveco Daily', 'actif'),
--   ('16-003-890-1', 60, 'MAN Lion', 'maintenance');
