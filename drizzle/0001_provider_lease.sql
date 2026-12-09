-- Coordinate concurrent provider refreshes with expiring database leases.
CREATE TABLE provider_lease (id TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL);
