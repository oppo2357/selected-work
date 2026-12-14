"""Trace a broken foreign key in a private, in-memory SQLite database."""
from contextlib import closing
import sqlite3

# Create a deliberately inconsistent fixture in memory only.
FIXTURE = """
PRAGMA foreign_keys = OFF;
CREATE TABLE orders (
    shop TEXT NOT NULL,
    order_no INTEGER NOT NULL,
    PRIMARY KEY (shop, order_no)
);
CREATE TABLE shipments (
    label TEXT PRIMARY KEY,
    shop TEXT,
    order_no INTEGER,
    FOREIGN KEY (shop, order_no)
        REFERENCES orders (shop, order_no)
) WITHOUT ROWID;
INSERT INTO orders VALUES ('North', 42);
INSERT INTO shipments VALUES
    ('S-14', 'North', 42),
    ('S-15', 'South', 42),
    ('S-16', 'South', NULL);
"""

FIND = """
SELECT s.label, s.shop, s.order_no
FROM shipments AS s
WHERE s.shop IS NOT NULL
  AND s.order_no IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM orders AS o
      WHERE o.shop = s.shop
        AND o.order_no = s.order_no
  )
ORDER BY s.label;
"""


def fixture(db):
    db.executescript(FIXTURE)
    db.commit()
    db.execute("PRAGMA foreign_keys = ON")
    if db.execute("PRAGMA foreign_keys").fetchone() != (1,):
        raise RuntimeError("SQLite foreign key checks are unavailable")


def show(db, title, sql):
    print(title)
    for row in db.execute(sql):
        print(" | ".join("NULL" if v is None else str(v) for v in row))


def main():
    with closing(sqlite3.connect(":memory:")) as db:
        fixture(db)
        show(db, "Structure", "PRAGMA integrity_check")
        show(db, "Violation", "PRAGMA foreign_key_check")
        show(db, "Key map", "PRAGMA foreign_key_list(shipments)")
        show(db, "Shipment", FIND)


if __name__ == "__main__":
    main()
