import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const page = "---\ntitle: Guide\n---\n\n## Section\n\nText.\n";

function buildSite(config: string, content: Record<string, string>, pages: string[]) {
  const fixtureDir = mkdtempSync(join(tmpdir(), "hextra-edit-url-"));
  const siteDir = join(fixtureDir, "site");
  const themesDir = join(siteDir, "themes");
  mkdirSync(themesDir, { recursive: true });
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
    rmSync(fixtureDir, { recursive: true, force: true });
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

// For non-default content roots, configure the edit base at the repository root.
const repoEditURL = editURL.replace("/main/content", "/main");

test("edit link uses the source path for a directory mounted at a different content path", () => {
  const links = buildSite(
    `${repoEditURL}module:\n  mounts:\n    - source: content\n      target: content\n    - source: extra/x\n      target: content/docs/x\n`,
    {
      "content/_index.md": "---\ntitle: Home\n---\n",
      "extra/x/guide.md": page,
    },
    ["docs/x/guide/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/extra/x/guide.md"]);
});

test("edit link uses the original filename for a renamed file mount", () => {
  const links = buildSite(
    `${repoEditURL}module:\n  mounts:\n    - source: content\n      target: content\n    - source: README.md\n      target: content/docs/guide.md\n`,
    {
      "content/_index.md": "---\ntitle: Home\n---\n",
      "README.md": page,
    },
    ["docs/guide/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/README.md"]);
});

test("edit link preserves a contentDir beginning with content but not equal to it", () => {
  const links = buildSite(
    `${repoEditURL}contentDir: content-en\n`,
    {
      "content-en/_index.md": "---\ntitle: Home\n---\n",
      "content-en/docs/guide.md": page,
    },
    ["docs/guide/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/content-en/docs/guide.md"]);
});

test("edit link falls back to the logical page path for a mount outside the project", () => {
  const links = buildSite(
    `${editURL}module:\n  mounts:\n    - source: content\n      target: content\n    - source: ../site-external\n      target: content/docs/external\n`,
    {
      "content/_index.md": "---\ntitle: Home\n---\n",
      "../site-external/guide.md": page,
    },
    ["docs/external/guide/index.html"]
  );

  expect(links).toEqual(["https://github.com/owner/repo/edit/main/content/docs/external/guide.md"]);
});
