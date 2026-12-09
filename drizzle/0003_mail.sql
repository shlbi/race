-- Track daily digest deliveries per athlete.
CREATE TABLE mailed (uid TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY(uid,day));