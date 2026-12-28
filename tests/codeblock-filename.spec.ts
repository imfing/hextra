import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("code block filename links to base_url or full_url", () => {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-codeblock-filename-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");

  mkdirSync(join(contentDir, "docs"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(
    join(siteDir, "hugo.yaml"),
    `title: Test
baseURL: https://example.org/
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
    join(contentDir, "docs", "codeblock.md"),
    `---
title: Code block
---

\`\`\`go {filename="/dir/only.go"}
package only
\`\`\`

\`\`\`go {base_url="https://example.com/base/",filename="/dir/base.go"}
package base
\`\`\`

\`\`\`go {full_url="https://example.com/full/target.go",filename="/dir/full.go"}
package full
\`\`\`

\`\`\`go {full_url="https://example.com/full/wins.go",base_url="https://example.com/base/",filename="precedence.go"}
package precedence
\`\`\`

\`\`\`go {full_url="",base_url="https://example.com/base/",filename="fallback.go"}
package fallback
\`\`\`

\`\`\`go {full_url="https://example.com/full/ignored.go"}
package nofilename
\`\`\`
`
  );

  try {
    execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir], { cwd: process.cwd(), stdio: "pipe" });

    const html = readFileSync(join(publishDir, "docs", "codeblock", "index.html"), "utf8");
    const headers = [...html.matchAll(/<div class="hextra-code-filename[^>]*>([\s\S]*?)<\/div>/g)].map((match) => match[1]);
    const link = (href: string, name: string) => new RegExp(`^<a [^>]*href="${href}" target="_blank" rel="noopener noreferrer">\\s*<span>${name}</span>`);

    // The block with full_url but no filename renders no header at all.
    expect(headers).toHaveLength(5);
    expect(html).not.toContain("https://example.com/full/ignored.go");

    const [only, base, full, precedence, fallback] = headers;
    expect(only).toBe("/dir/only.go");
    expect(base).toMatch(link("https://example.com/base/dir/base.go", "dir/base.go"));
    expect(full).toMatch(link("https://example.com/full/target.go", "dir/full.go"));
    expect(precedence).toMatch(link("https://example.com/full/wins.go", "precedence.go"));
    expect(fallback).toMatch(link("https://example.com/base/fallback.go", "fallback.go"));
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
});
