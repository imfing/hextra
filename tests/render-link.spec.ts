import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("render hook resolves Markdown page links to Hugo clean URLs", () => {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-render-link-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");

  mkdirSync(join(contentDir, "docs", "guide", "bundle"), { recursive: true });
  mkdirSync(join(contentDir, "docs", "guide", "sub"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(
    join(siteDir, "hugo.yaml"),
    `title: Test
baseURL: https://example.org/base/
theme: hextra
`
  );
  writeFileSync(
    join(contentDir, "_index.md"),
    `---
title: Home
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "_index.md"),
    `---
title: Docs
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "overview.md"),
    `---
title: Overview
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "_index.md"),
    `---
title: Guide
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "sibling.md"),
    `---
title: Sibling
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "sub", "topic.md"),
    `---
title: Topic
---
`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "current.md"),
    `---
title: Current
---

[Sibling](./sibling.md)
[Parent](../overview.md)
[Nested](sub/topic.md?view=full#part)
[Absolute](/docs/overview.md#top)
[Missing](missing.md?x=1#frag)
[Remote](https://example.com/readme.md)
`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "bundle", "index.md"),
    `---
title: Bundle
---

[Bundle sibling](../sibling.md)
`
  );

  try {
    execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir], { cwd: process.cwd(), stdio: "pipe" });

    const html = readFileSync(join(publishDir, "docs", "guide", "current", "index.html"), "utf8");
    const contentStart = html.indexOf('<div class="content">');
    const contentEnd = html.indexOf('<div class="hx:mt-16"', contentStart);
    const contentHtml = html.slice(contentStart, contentEnd);

    expect(contentStart).toBeGreaterThanOrEqual(0);
    expect(contentEnd).toBeGreaterThan(contentStart);
    expect(contentHtml).toContain('href="/base/docs/guide/sibling/">Sibling');
    expect(contentHtml).toContain('href="/base/docs/overview/">Parent');
    expect(contentHtml).toContain('href="/base/docs/guide/sub/topic/?view=full#part">Nested');
    expect(contentHtml).toContain('href="/base/docs/overview/#top">Absolute');
    expect(contentHtml).toContain('href="missing.md?x=1#frag">Missing');
    expect(contentHtml).toContain('href="https://example.com/readme.md" target="_blank" rel="noopener">Remote');

    const bundleHtml = readFileSync(join(publishDir, "docs", "guide", "bundle", "index.html"), "utf8");
    expect(bundleHtml).toContain('href="/base/docs/guide/sibling/">Bundle sibling');
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
});

test("links inside callouts and tabs resolve against the current page", () => {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-render-link-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");
  const shortcodesDir = join(siteDir, "layouts", "_shortcodes");

  mkdirSync(join(contentDir, "docs", "guide"), { recursive: true });
  mkdirSync(shortcodesDir, { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(
    join(siteDir, "hugo.yaml"),
    `title: Test
baseURL: https://example.org/base/
theme: hextra
`
  );
  for (const page of ["_index.md", "docs/_index.md", "docs/overview.md", "docs/guide/_index.md", "docs/guide/sibling.md"]) {
    writeFileSync(join(contentDir, page), `---\ntitle: Page\n---\n`);
  }
  // A site-level shortcode that calls the tabs partial without the "page" key.
  writeFileSync(
    join(shortcodesDir, "legacy-tabs.html"),
    `{{- partial "shortcodes/tabs" (dict "tabs" (slice (dict "id" 0 "name" "Legacy" "content" "[Legacy](/docs/overview.md) **bold**" "selected" true)) "enableSync" false "id" .Ordinal) -}}`
  );
  writeFileSync(
    join(contentDir, "docs", "guide", "current.md"),
    `---
title: Current
---

{{< callout >}}
[Callout sibling](./sibling.md)
[Callout absolute](/docs/guide/sibling.md?view=full#part)
[Callout missing](missing.md)
{{< /callout >}}

{{< tabs >}}
{{< tab name="A" >}}
[Tab parent](../overview.md)
[Tab absolute](/docs/overview.md)
{{< /tab >}}
{{< /tabs >}}

{{< legacy-tabs >}}
`
  );

  try {
    execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir], { cwd: process.cwd(), stdio: "pipe" });

    const html = readFileSync(join(publishDir, "docs", "guide", "current", "index.html"), "utf8");
    // Relative to the current page, as in the page body.
    expect(html).toContain('href="/base/docs/guide/sibling/">Callout sibling');
    expect(html).toContain('href="/base/docs/overview/">Tab parent');
    // A leading slash resolves from the content root.
    expect(html).toContain('href="/base/docs/guide/sibling/?view=full#part">Callout absolute');
    expect(html).toContain('href="/base/docs/overview/">Tab absolute');
    expect(html).toContain('href="missing.md">Callout missing');
    // The partial still renders content when no page is passed.
    expect(html).toContain('href="/base/docs/overview/">Legacy</a> <strong>bold</strong>');
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
});
