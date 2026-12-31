"""Offline render retry demonstration. Python 3.10+, standard library only."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from pathlib import Path
import sqlite3
import tempfile
from threading import Barrier
import unittest


@contextmanager
def transaction(path):
    with closing(sqlite3.connect(path, timeout=10)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        yield db


def submit(path, account, key, scene):
    """The client persists a fresh key per deliberate render before sending."""
    with transaction(path) as db:
        existing = db.execute(
            "SELECT id, scene FROM jobs WHERE account=? AND token=?", (account, key)
        ).fetchone()
        if existing:
            if existing[1] != scene:
                raise ValueError("Changed scene requires a fresh key")
            return existing[0]
        if not db.execute(
            "UPDATE credits SET balance=balance-1 WHERE account=? AND balance>0", (account,)
        ).rowcount:
            raise ValueError("No credit")
        return db.execute(
            "INSERT INTO jobs(account,token,scene) VALUES(?,?,?)", (account,key,scene)
        ).lastrowid


def complete(path, job, result):
    """Internal mock callback, after provider authentication in a real service."""
    if not result:
        raise ValueError("Missing output")
    with transaction(path) as db:
        row = db.execute("SELECT output FROM jobs WHERE id=?", (job,)).fetchone()
        if not row or row[0] not in (None, result):
            raise ValueError("Unknown job or conflicting output")
        if row[0] is None:
            db.execute("UPDATE jobs SET output=? WHERE id=?", (result,job))
        return result


class RetryTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name) / "renders.db"
        with transaction(self.path) as db:
            db.execute("CREATE TABLE credits(account TEXT PRIMARY KEY,balance INTEGER NOT NULL CHECK(balance>=0))")
            db.execute("CREATE TABLE jobs(id INTEGER PRIMARY KEY, account TEXT NOT NULL, token TEXT NOT NULL, scene TEXT NOT NULL, output BLOB, UNIQUE(account,token))")
            db.executemany("INSERT INTO credits VALUES(?,?)", [('a',1),('b',1)])

    def race(self, fn):
        gate = Barrier(8, timeout=10)
        def start(i):
            gate.wait()
            return fn(i)
        with ThreadPoolExecutor(max_workers=8) as pool:
            return list(pool.map(start, range(8)))

    def test_lost_reply_then_eight_retries(self):
        submit(self.path,'a','k','dawn')  # discard the committed response
        ids = self.race(lambda i: submit(self.path,'a','k','dawn'))
        self.assertEqual(len(set(ids)),1)
        # Render one synthetic pixel as a binary PPM from the queued scene.
        with transaction(self.path) as db:
            pending = db.execute("SELECT id,scene FROM jobs WHERE output IS NULL").fetchall()
        self.assertEqual(pending,[(ids[0],'dawn')])
        output = b'P6\n1 1\n255\n' + bytes([249,150,94])
        for _ in range(2):
            self.assertEqual(complete(self.path,ids[0],output),output)
        with self.assertRaises(ValueError):
            complete(self.path,ids[0],b'other')
        resumed = submit(self.path,'a','k','dawn')
        with transaction(self.path) as db:
            self.assertEqual(db.execute("SELECT id,output FROM jobs").fetchall(),[(resumed,output)])
            self.assertEqual(db.execute("SELECT balance FROM credits WHERE account='a'").fetchone(),(0,))

    def test_fresh_concurrent_requests(self):
        ids = self.race(lambda i: submit(self.path,'a','same','dawn'))
        self.assertEqual(len(set(ids)),1)

    def test_account_scope_and_changed_input(self):
        first = submit(self.path,'a','k','dawn')
        self.assertNotEqual(first,submit(self.path,'b','k','dawn'))
        with self.assertRaisesRegex(ValueError,'Changed scene'):
            submit(self.path,'a','k','night')

    def test_last_credit(self):
        def order(i):
            try:
                return submit(self.path,'a',str(i),'dawn')
            except ValueError as error:
                self.assertEqual(str(error),'No credit')
                return None
        self.assertEqual(self.race(order).count(None),7)

    def test_insert_failure_rolls_back_debit(self):
        with self.assertRaises(sqlite3.IntegrityError):
            submit(self.path,'a','bad',None)
        self.assertIsNotNone(submit(self.path,'a','good','dawn'))


if __name__ == '__main__':
    unittest.main(verbosity=2)
