import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const config = `title: Test
baseURL: https://example.org/
theme: hextra
defaultContentLanguage: en
languages:
  en:
    weight: 1
  fr:
    weight: 2
outputs:
  page: [html, markdown]
  section: [html, rss, markdown]
params:
  page:
    contextMenu:
      enable: true
`;

const content: Record<string, string> = {
  "_index.md": "---\ntitle: Home\n---\n",
  "docs/_index.md": "---\ntitle: Docs\n---\n",
  "docs/page.md": "---\ntitle: Page\ncanonical: https://example.com/original/\n---\n\n```sh\necho hello\n```\n",
  "blog/_index.md": "---\ntitle: Blog\n---\n",
  "blog/post.md": "---\ntitle: Post\ndate: 2024-01-01\ntags: [news]\n---\n",
  "about/_index.md": "---\ntitle: About\n---\n",
  "about/team.md": "---\ntitle: Team\n---\n",
  "archives.md": "---\ntitle: Archives\nlayout: archives\n---\n",
  "glossary.md": "---\ntitle: Glossary\nlayout: glossary\n---\n",
  "wide.md": "---\ntitle: Wide\nlayout: wide\n---\n",
};

// Layouts whose page content is an <article>.
const articlePages = ["", "docs", "docs/page", "blog", "blog/post", "about", "about/team", "archives", "glossary", "tags", "tags/news"];

test.describe("generated HTML", () => {
  let siteDir: string;
  const readPage = (path: string) => readFileSync(join(siteDir, "public", path, "index.html"), "utf8");

  test.beforeAll(() => {
    siteDir = mkdtempSync(join(tmpdir(), "hextra-html-validity-"));
    const themesDir = join(siteDir, "themes");
    mkdirSync(themesDir);
    symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");
    writeFileSync(join(siteDir, "hugo.yaml"), config);
    for (const [file, body] of Object.entries(content)) {
      const path = join(siteDir, "content", file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, body);
    }
    execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", join(siteDir, "public")], { cwd: process.cwd(), stdio: "pipe" });
  });

  test.afterAll(() => {
    if (siteDir) rmSync(siteDir, { recursive: true, force: true });
  });

  test("buttons contain no div", () => {
    const html = readPage("docs/page");
    const buttons = html.match(/<button[\s\S]*?<\/button>/g) ?? [];

    for (const name of ["hextra-theme-toggle", "hextra-language-switcher", "hextra-code-copy-btn", "hextra-page-context-menu-copy", "hextra-page-context-menu-toggle", 'data-action="view"']) {
      expect(
        buttons.some((button) => button.includes(name)),
        name
      ).toBe(true);
    }
    expect(buttons.filter((button) => button.includes("<div"))).toEqual([]);
  });

  for (const path of [...articlePages, "wide"]) {
    test(`/${path} has one main element, outside any article`, () => {
      const html = readPage(path);

      expect(html.match(/<main\b/g)).toHaveLength(1);
      expect(html.match(/id="content"/g)).toHaveLength(1);
      expect(html).toMatch(/<main\s+id="content"/);

      const articles = html.match(/<article\b[\s\S]*?<\/article>/g) ?? [];
      expect(articles).toHaveLength(articlePages.includes(path) ? 1 : 0);
      expect(articles.filter((article) => article.includes("<main"))).toEqual([]);
    });
  }

  test("microdata properties belong to an item", () => {
    const html = readPage("docs/page");

    expect(html).toMatch(/<meta itemprop="name" content="Page"/);
    expect(html).toMatch(/<html [^>]*\bitemscope\b[^>]*\bitemtype="https:\/\/schema\.org\/WebPage"/);
  });

  test("canonical links have rel and no itemprop", () => {
    expect(readPage("docs/page")).toContain('<link rel="canonical" href="https://example.com/original/" />');
    expect(readPage("blog/post")).toContain('<link rel="canonical" href="https://example.org/blog/post/" />');
  });

  test("search input type allows the combobox role", () => {
    const input = readPage("docs/page").match(/<input\s[^>]*hextra-search-input[^>]*>/)?.[0];

    expect(input).toContain('role="combobox"');
    expect(input).toContain('type="text"');
  });
});
