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
markup:
  goldmark:
    renderer:
      unsafe: true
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
  // The theme's icon data has aria-hidden on "terminal" and not on "warning".
  "icons.md": `---
title: Icons
---

{{< tabs >}}
{{< tab name="With" icon="terminal" >}}one{{< /tab >}}
{{< tab name="Without" icon="warning" >}}two{{< /tab >}}
{{< /tabs >}}

{{< card link="/" title="Card" icon="terminal" >}}

{{< icon name="terminal" attributes="height=2em" >}}
{{< icon name="terminal" attributes="height=3em class='aria-hidden:block'" >}}
{{< icon name="terminal" attributes="height=4em class='x aria-hidden y'" >}}
{{< icon name="terminal" attributes="height=5em aria-hidden=false" >}}
{{< icon name="terminal" attributes="height=6em class='x' aria-hidden='false'" >}}
`,
  // The theme's icon data has line breaks in "github" and not in "sparkles".
  "badges.md": `---
title: Badges
---

plain-before {{< badge "Plain" >}} plain-after

icon-before {{< badge content="Icon" icon="sparkles" >}} icon-after

link-before {{< badge content="Link" link="https://example.com/" >}} link-after

both-before {{< badge content="Both" link="https://example.com/" icon="sparkles" >}} both-after

{{< callout >}}
{{< badge "Start" >}} start **bold**

- {{< badge content="Item" icon="sparkles" >}} item **bold**

| Name | Badge |
| ---- | ----- |
| row  | {{< badge content="Cell" link="https://example.com/" >}} |
| row  | {{< badge content="IconCell" icon="github" >}} |
{{< /callout >}}

{{% badge "Percent" %}} percent **bold**

| Name | Badge |
| ---- | ----- |
| row  | {{% badge content="PercentCell" icon="github" %}} |
`,
  "media.md": `---
title: Media
---

{{< asciinema file="https://example.com/a.cast" poster="npt:0:03" markers="1:One,2:Two" >}}

{{< asciinema file="https://example.com/b.cast" markers="1:One" >}}

{{< pdf "https://example.com/a.pdf" >}}
`,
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

  test("404 page has a title and keeps its styles in the head", () => {
    const html = readFileSync(join(siteDir, "public", "404.html"), "utf8");
    const heads = html.match(/<head>[\s\S]*?<\/head>/g) ?? [];
    const body = html.slice(html.indexOf("<body"));

    expect(heads).toHaveLength(1);
    expect(heads[0]).toMatch(/<meta charset="utf-8"/);
    expect(heads[0]).toMatch(/<meta name="viewport" content="width=device-width, initial-scale=1.0"/);
    expect(heads[0]).toContain("<title>404 Page not found – Test</title>");
    expect(heads[0]).toContain("<style>");
    expect(body).not.toContain("<style");
  });

  test("badges stay inside their paragraph", () => {
    const html = readPage("badges");

    for (const name of ["plain", "icon", "link", "both"]) {
      const paragraph = html.match(new RegExp(`<p>${name}-before [\\s\\S]*? ${name}-after</p>`))?.[0] ?? "";

      expect(paragraph, name).toContain('class="hextra-badge');
      expect(paragraph, name).not.toContain("<div");
    }
  });

  test("badges rendered before the Markdown around them stay in place", () => {
    const html = readPage("badges");

    expect(html).toMatch(/<p><span class="hextra-badge[^\n]*Start<\/span><\/span> start <strong>bold<\/strong><\/p>/);
    expect(html).toMatch(/<li><span class="hextra-badge[^\n]*Item<\/span><\/span> item <strong>bold<\/strong><\/li>/);
    expect(html).toMatch(/<td>row<\/td>\s*<td><a [^\n]*Cell<\/span><\/span><\/a><\/td>\s*<\/tr>/);
    expect(html).toMatch(/<td>row<\/td>\s*<td><span class="hextra-badge[^\n]*<svg[^\n]*>IconCell<\/span><\/span><\/td>\s*<\/tr>\s*<\/tbody>/);
    expect(html).toMatch(/<p><span class="hextra-badge[^\n]*Percent<\/span><\/span> percent <strong>bold<\/strong><\/p>/);
    expect(html).toMatch(/<td>row<\/td>\s*<td><span class="hextra-badge[^\n]*<svg[^\n]*>PercentCell<\/span><\/span><\/td>\s*<\/tr>\s*<\/tbody>/);
  });

  for (const path of ["blog", "tags/news"]) {
    test(`/${path} entries are h2 headings`, () => {
      const main = readPage(path).match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";

      expect(main.match(/<h[2-6]\b/g)).toEqual(["<h2"]);
      expect(main).toMatch(/<h2>\s*<a [^>]*href="[^"]*\/blog\/post\/"/);
    });
  }

  test("asciinema attributes are separated by spaces", () => {
    const players = readPage("media").match(/<div class="asciinema-player"[^>]*>/g) ?? [];

    expect(players).toHaveLength(2);
    expect(players[0]).toMatch(/\sdata-poster="npt:0:03"\sdata-markers="/);
    expect(players[1]).toMatch(/\sdata-loop="false"\sdata-markers="/);
  });

  test("PDF iframe takes its full width from a class", () => {
    const iframe = readPage("media").match(/<iframe[^>]*>/)?.[0] ?? "";

    expect(iframe).toContain('class="hx:w-full"');
    expect(iframe).not.toMatch(/\swidth=/);
  });

  test("icons have at most one aria-hidden attribute", () => {
    const html = readPage("icons");
    const svgAfter = (marker: string) => {
      const start = html.indexOf(marker);
      expect(start, marker).toBeGreaterThan(-1);
      return html.slice(start).match(/<svg[^>]*>/)?.[0] ?? "";
    };
    const hidden = (svg: string) => svg.match(/\saria-hidden=[^\s>]+/g);

    // Tabs pass aria-hidden to every icon.
    expect(hidden(svgAfter('id="tabs-tab-tabs-00-0"'))).toEqual([' aria-hidden="true"']);
    expect(hidden(svgAfter('id="tabs-tab-tabs-00-1"'))).toEqual([' aria-hidden="true"']);

    // Without one from the caller, the icon keeps its own.
    expect(hidden(svgAfter("hextra-card-icon"))).toEqual([' aria-hidden="true"']);
    expect(hidden(html.match(/<svg height=2em[^>]*>/)?.[0] ?? "")).toEqual([' aria-hidden="true"']);
    expect(hidden(html.match(/<svg height=3em[^>]*>/)?.[0] ?? "")).toEqual([' aria-hidden="true"']);

    // The words inside another attribute's value do not count.
    expect(html.match(/<svg height=4em[^>]*>/)?.[0]).toContain(' aria-hidden="true"');

    // The caller's value wins.
    expect(hidden(html.match(/<svg height=5em[^>]*>/)?.[0] ?? "")).toEqual([" aria-hidden=false"]);
    expect(hidden(html.match(/<svg height=6em[^>]*>/)?.[0] ?? "")).toEqual([" aria-hidden='false'"]);
  });
});
