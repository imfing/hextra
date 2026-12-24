import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const page = "---\ntitle: Guide\n---\n\n## Section\n\nText.\n";

function buildSite(config: string, content: Record<string, string>, pages: string[]) {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-edit-url-"));
  const themesDir = join(siteDir, "themes");
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(join(siteDir, "hugo.yaml"), `title: Test\nbaseURL: https://example.org/\ntheme: hextra\n${config}`);
  for (const [file, body] of Object.entries(content)) {
    mkdirSync(dirname(join(siteDir, file)), { recursive: true });
    writeFileSync(join(siteDir, file), body);
  }

  try {
    const result = spawnSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", join(siteDir, "public")], {
      cwd: process.cwd(),
      encoding: "utf8",
    });
    expect(result.status, result.stderr).toBe(0);
    return pages.map((p) => {
      const html = readFileSync(join(siteDir, "public", p), "utf8");
      // The link text is translated, so find the edit link by its target.
      return html.match(/href="(https:\/\/(?:github\.com\/owner\/repo\/edit|example\.com)\/[^"]*)"/)?.[1];
    });
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
}

// Search is off so the build does not need to download FlexSearch.
const editURL = "params:\n  search:\n    enable: false\n  editURL:\n    enable: true\n    base: https://github.com/owner/repo/edit/main/content\n";

test("edit link points at the page source under the content directory", () => {
  const links = buildSite(
    editURL,
    {
      "content/_index.md": "---\ntitle: Home\n---\n",
      "content/docs/_index.md": "---\ntitle: Docs\n---\n",
      "content/docs/guide.md": page,
      "content/docs/bundle/index.md": page,
    },
    ["docs/guide/index.html", "docs/bundle/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/content/docs/guide.md", "https://github.com/owner/repo/edit/main/content/docs/bundle/index.md"]);
});

test("edit link keeps the language directory of a per-language contentDir", () => {
  const links = buildSite(
    `${editURL}defaultContentLanguage: en\nlanguages:\n  en:\n    contentDir: content/en\n    weight: 1\n  fr:\n    contentDir: content/fr\n    weight: 2\n`,
    {
      "content/en/_index.md": "---\ntitle: Home\n---\n",
      "content/en/docs/guide.md": page,
      "content/fr/_index.md": "---\ntitle: Accueil\n---\n",
      "content/fr/docs/guide.md": page,
    },
    ["docs/guide/index.html", "fr/docs/guide/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/content/en/docs/guide.md", "https://github.com/owner/repo/edit/main/content/fr/docs/guide.md"]);
});

test("editURL in front matter replaces the generated link", () => {
  const links = buildSite(
    editURL,
    {
      "content/_index.md": "---\ntitle: Home\n---\n",
      "content/docs/guide.md": "---\ntitle: Guide\neditURL: https://example.com/elsewhere.md\n---\n\n## Section\n",
    },
    ["docs/guide/index.html"]
  );

  expect(links).toEqual(["https://example.com/elsewhere.md"]);
});
