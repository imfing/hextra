import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Keyword colors of the GitHub styles that Hextra bundles as a fallback.
// The light one is Hextra's darker replacement for github's #cf222e.
const GITHUB_LIGHT_KEYWORD = "#b91c28";
const GITHUB_DARK_KEYWORD = "#ff7b72";

// css.ChromaStyles, which Hextra uses to generate the styles, is new in Hugo v0.165.0.
function supportsChromaStyles(): boolean {
  const version = execFileSync("hugo", ["version"], { encoding: "utf8" }).match(/v(\d+)\.(\d+)\.(\d+)/);
  if (!version) throw new Error("cannot parse `hugo version` output");
  const [major, minor] = version.slice(1).map(Number);
  return major > 0 || minor >= 165;
}

function buildSite(style?: string): string {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-highlight-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");

  try {
    mkdirSync(contentDir);
    mkdirSync(themesDir);
    symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

    writeFileSync(
      join(siteDir, "hugo.yaml"),
      `title: Test
baseURL: https://example.org/
theme: hextra
markup:
  highlight:
    noClasses: false
${style ? `    style: ${style}\n` : ""}`
    );
    writeFileSync(
      join(contentDir, "_index.md"),
      `---
title: Code
---

\`\`\`python
def say_hello():
    print("Hello!")
\`\`\`
`
    );

    try {
      execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir], {
        cwd: process.cwd(),
        stdio: "pipe",
      });
    } catch (error: any) {
      throw new Error(`hugo build failed:\n${error.stderr?.toString() ?? error.message}`);
    }

    const html = readFileSync(join(publishDir, "index.html"), "utf8");
    const stylesheetPath = html.match(/href="([^"]*\/css\/compiled\/main[^"]*\.css)"/)?.[1];
    expect(stylesheetPath, "Hextra should publish the main stylesheet").toBeTruthy();

    return readFileSync(join(publishDir, new URL(stylesheetPath!, "https://example.org").pathname), "utf8");
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
}

test("syntax highlighting follows markup.highlight.style in light and dark mode", () => {
  test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");
  const css = buildSite("gruvbox");

  // gruvbox is a dark style; Hextra pairs it with gruvbox-light for light mode.
  expect(css).toMatch(/\.dark \.chroma\{[^}]*background-color:#282828/);
  expect(css).toMatch(/\.light \.chroma\{[^}]*background-color:#fbf1c7/);

  // No bundled GitHub token colors may mix with the configured style.
  expect(css).not.toContain(GITHUB_LIGHT_KEYWORD);
  expect(css).not.toContain(GITHUB_DARK_KEYWORD);
});

// Hugo's default style is monokai, and templates cannot tell it apart from an unset style.
for (const style of [undefined, "monokai"]) {
  test(`${style ?? "an unset style"} defaults to the GitHub styles`, () => {
    test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");
    const css = buildSite(style);

    expect(css).toMatch(/\.light \.chroma\{[^}]*background-color:#f7f7f7/);
    expect(css).toMatch(/\.dark \.chroma\{[^}]*background-color:#0d1117/);
    expect(css).not.toContain("#272822");
  });
}

test("monokailight selects the Monokai light and dark pair", () => {
  test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");
  const css = buildSite("monokailight");

  expect(css).toMatch(/\.light \.chroma\{[^}]*background-color:#fafafa/);
  expect(css).toMatch(/\.dark \.chroma\{[^}]*background-color:#272822/);
});

test("a style without a light/dark counterpart is used in its own mode only", () => {
  test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");
  // dracula is a dark style with no light counterpart; css.ChromaStyles fails when asked for its light mode.
  const dracula = buildSite("dracula");
  expect(dracula).toMatch(/\.dark \.chroma\{[^}]*background-color:#282a36/);
  expect(dracula).toMatch(/\.light \.chroma\{[^}]*background-color:#f7f7f7/);
  expect(dracula).not.toContain(GITHUB_DARK_KEYWORD);

  // vs is a light style with no dark counterpart.
  const vs = buildSite("vs");
  expect(vs).toMatch(/\.light \.chroma\{[^}]*background-color:#fff/);
  expect(vs).toMatch(/\.dark \.chroma\{[^}]*background-color:#0d1117/);

  // Nothing may apply outside its mode.
  for (const css of [dracula, vs]) {
    expect(css).not.toMatch(/(?<!\.(?:light|dark) )\.chroma\{[^}]*background-color/);
  }
});

test("the default light style keeps low-contrast tokens at WCAG AA contrast", () => {
  test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");
  const css = buildSite();

  // github's #6a737d (e.g. Python `self`) is below 4.5:1 on the tinted code background.
  expect(css).not.toContain("#6a737d");
  expect(css).toMatch(/\.light \.chroma \.bp\{color:#57606a/);

  // github's #cf222e keyword red is below 4.5:1 on highlighted lines.
  expect(css).not.toContain("#cf222e");
  expect(css).toMatch(new RegExp(`\\.light \\.chroma \\.k\\{color:${GITHUB_LIGHT_KEYWORD}`));
});

test("syntax highlighting applies without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/docs/guide/syntax-highlighting/");

  // The mode-scoped styles need the `light` class that the head script would otherwise set.
  await expect(page.locator("html")).toHaveClass(/(^|\s)light(\s|$)/);
  const code = page.locator(".chroma code").first();
  const textColor = await code.evaluate((el) => getComputedStyle(el).color);
  const tokenColors = await code.locator("span[class]:not(.line):not(.cl)").evaluateAll((els) => els.map((el) => getComputedStyle(el).color));
  expect(tokenColors.some((color) => color !== textColor)).toBe(true);

  await context.close();
});

test("an unknown style fails the build", () => {
  test.skip(!supportsChromaStyles(), "requires Hugo >= 0.165.0");

  expect(() => buildSite("not-a-style")).toThrow(/invalid style: not-a-style/);
});

test("precompiled main.css does not bundle syntax highlighting token colors", () => {
  const css = readFileSync(join(process.cwd(), "assets/css/compiled/main.css"), "utf8");

  expect(css).not.toMatch(/\.chroma \.k\s*\{/);
});

test("older Hugo versions fall back to the bundled GitHub styles", () => {
  test.skip(supportsChromaStyles(), "requires Hugo < 0.165.0");
  const css = buildSite("gruvbox");

  expect(css).toMatch(new RegExp(`\\.light \\.chroma \\.k\\{color:${GITHUB_LIGHT_KEYWORD}`));
  expect(css).toMatch(new RegExp(`\\.dark \\.chroma \\.k\\{color:${GITHUB_DARK_KEYWORD}`));
});
