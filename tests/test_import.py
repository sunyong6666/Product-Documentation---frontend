from pathlib import Path
from tempfile import TemporaryDirectory
import json
import unittest

from scripts.import_docs import BASE, compile_product, render_article, confined


class ManualImport(unittest.TestCase):
    def test_current_manual(self):
        config = json.loads((BASE / "catalog.json").read_text(encoding="utf-8"))
        with TemporaryDirectory() as folder:
            assets = {}
            product = compile_product(config[0], Path(folder), assets)
            articles = {p["id"]: p for p in product["pages"]}
            self.assertEqual(len(product["tree"]), 7)
            self.assertEqual(len(articles), 23)
            self.assertEqual(list(articles)[:4], ["introduction", "quick-start", "controls", "iic"])
            self.assertEqual(list(articles)[-1], "firmware")
            self.assertIn("CO1.png", articles["objects"]["html"])
            self.assertIn("E7.png", articles["ev3"]["html"])
            self.assertIn("A20.png", articles["arduino"]["html"])
            self.assertIn("Q3.gif", articles["quick-start"]["html"])
            self.assertEqual(articles["line"]["title"], "Line Recognition")
            self.assertEqual(articles["tracking"]["title"], "Color Block Tracking")
            self.assertGreaterEqual(len(assets), 174)
            for page in articles.values():
                ids = [h["id"] for h in page["headings"]]
                self.assertEqual(len(ids), len(set(ids)))
                self.assertNotIn("![]", page["html"])
                self.assertNotIn("**", page["html"])
                self.assertNotIn('src="http', page["html"])

    def test_code_and_duplicate_titles(self):
        data = render_article("# Example\n## Demo\n```plain\n<font>** Some **</font>\n```\n## Demo\n", {})
        self.assertEqual([h["id"] for h in data["headings"]], ["demo", "demo-2"])
        self.assertIn("&lt;font&gt;** Some **&lt;/font&gt;", data["html"])

    def test_nested_import_and_links(self):
        with TemporaryDirectory() as d:
            folder = Path(d)
            entry = folder / "index.rst"
            entry.write_text("Manual\n====\n.. toctree::\n   :maxdepth: 2\n\n   A <start.md>\n   next.md")
            (folder / "start.md").write_text("# Start\n[more](next.md#section)")
            (folder / "next.md").write_text("# Next\n## Section")
            config = dict(id="demo", entry=str(entry))
            product = compile_product(config, folder / "out", {})
            self.assertIn('href="#/docs/demo/next/section"', product["pages"][0]["html"])
            entry.write_text("Manual\n====\n.. toctree::\n   index")
            with self.assertRaisesRegex(ValueError, "cycle"):
                compile_product(config, folder / "out", {})
            with self.assertRaises(ValueError):
                confined(folder.resolve(), folder / ".." / "outside.md")
