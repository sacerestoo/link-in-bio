import importlib.util
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("check-migration-column-drops.py").resolve()
SPEC = importlib.util.spec_from_file_location("column_drops", SCRIPT)
guard = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(guard)


class ColumnDropTests(unittest.TestCase):
    def test_direct_drop_variants(self):
        for sql in [
            'ALTER TABLE "public"."user" DROP COLUMN "username";',
            "ALTER TABLE users DROP username CASCADE;",
            "alter table if exists only public.users drop /* note */ column if exists username;",
            "ALTER TABLE ONLY (public.users) DROP COLUMN old_name;",
            "ALTER TABLE public.users * DROP COLUMN old_name;",
            "ALTER TABLE users ADD COLUMN b numeric(10, 2), DROP COLUMN a;",
            "/* nested /* comment */ here */ ALTER\nTABLE users DROP\nCOLUMN username;",
        ]:
            with self.subTest(sql=sql):
                self.assertTrue(guard.has_column_drop(sql))

    def test_other_changes_and_sql_text(self):
        for sql in [
            "ALTER TABLE users DROP CONSTRAINT old_name;",
            "ALTER TABLE users ALTER COLUMN old_name DROP DEFAULT;",
            "ALTER TABLE users ALTER old_name DROP NOT NULL;",
            """ALTER TABLE users ADD COLUMN text_col text DEFAULT 'ALTER TABLE t DROP COLUMN x';""",
            'ALTER TABLE users RENAME COLUMN "DROP COLUMN" TO username;',
            "SELECT E'ignore \\' ALTER TABLE users DROP COLUMN old_name';",
            "SELECT $$ALTER TABLE users DROP COLUMN old_name;$$;",
            "-- ALTER TABLE users DROP COLUMN x;\nALTER TABLE users ADD COLUMN y text;",
            "ALTER TABLE users ADD COLUMN payload jsonb DEFAULT '{}'::jsonb;",
        ]:
            with self.subTest(sql=sql):
                self.assertFalse(guard.has_column_drop(sql))

    def test_repository_enforces_cleanup_only_routes_and_ignores_history(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)

            def git(*args):
                return subprocess.check_output(
                    ["git", "-c", "user.name=CI", "-c", "user.email=ci@example.test", *args],
                    cwd=root, text=True, stderr=subprocess.DEVNULL,
                ).strip()

            git("init", "-q")
            folder = root / guard.MIGRATIONS
            folder.mkdir(parents=True)
            (folder / "000_history.sql").write_text("ALTER TABLE u DROP COLUMN historical;\n")
            git("add", ".")
            git("commit", "-qm", "baseline")
            base = git("rev-parse", "HEAD")

            def run(*args):
                return subprocess.run(
                    [sys.executable, str(SCRIPT), base, "HEAD", *args], cwd=root,
                    capture_output=True, text=True, check=False,
                )

            self.assertEqual(run().returncode, 0)
            candidate = folder / "001_new.sql"
            candidate.write_text("ALTER TABLE u DROP COLUMN pending;\n")
            git("add", ".")
            git("commit", "-qm", "candidate")
            cleanup = ("--base-ref", "dev", "--head-ref", "cleanup/username")
            release = ("--base-ref", "main", "--head-ref", "dev")
            trusted = ("--same-repository", "true")
            rejected = run()
            self.assertEqual(rejected.returncode, 1)
            self.assertIn("001_new.sql", rejected.stderr)
            self.assertNotIn("000_history.sql", rejected.stderr)
            self.assertEqual(run(*cleanup).returncode, 1)
            self.assertEqual(run(*cleanup, *trusted).returncode, 0)
            self.assertEqual(run(*release, *trusted).returncode, 0)
            (root / "unrelated.txt").write_text("Unrelated change\n")
            git("add", ".")
            git("commit", "-qm", "mixed change")
            self.assertEqual(run(*cleanup, *trusted).returncode, 1)
            self.assertEqual(run(*release, *trusted).returncode, 1)

    def test_table_and_truncate_are_cleanup_sql(self):
        self.assertTrue(guard.is_cleanup_sql("DROP /* name */ TABLE t;"))
        self.assertTrue(guard.is_cleanup_sql("TRUNCATE t;"))
        self.assertFalse(guard.is_cleanup_sql("UPDATE t SET a = b;"))


if __name__ == "__main__":
    unittest.main()
