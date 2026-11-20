import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function buildSite(favicon: string, staticFiles: string[] = []) {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-favicon-"));
  const themesDir = join(siteDir, "themes");
  const publishDir = join(siteDir, "public");

  mkdirSync(join(siteDir, "content"), { recursive: true });
  mkdirSync(join(siteDir, "static"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(join(siteDir, "hugo.yaml"), `title: Test\nbaseURL: https://example.org/base/\ntheme: hextra\n${favicon}`);
  writeFileSync(join(siteDir, "content", "_index.md"), "---\ntitle: Home\n---\n");
  for (const file of staticFiles) {
    writeFileSync(join(siteDir, "static", file), "<svg xmlns='http://www.w3.org/2000/svg'/>");
  }

  try {
    execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir, "--environment", "development"], {
      cwd: process.cwd(),
      stdio: "pipe",
    });
    const html = readFileSync(join(publishDir, "index.html"), "utf8");
    // The development environment keeps the core script unminified at js/main.js.
    const js = readFileSync(join(publishDir, "js", "main.js"), "utf8");
    return { icons: html.match(/<link rel="icon[^>]*>/g) ?? [], html, js };
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
}

test("favicon links default to the bundled theme icons", () => {
  const { icons, html } = buildSite("");

  expect(icons).toEqual([
    '<link rel="icon" href="/base/favicon.ico" sizes="32x32" />',
    '<link rel="icon" href="/base/favicon.svg" type="image/svg+xml" id="favicon-svg" />',
    '<link rel="icon" href="/base/favicon-16x16.png" type="image/png" sizes="16x16" />',
    '<link rel="icon" href="/base/favicon-32x32.png" type="image/png" sizes="32x32" />',
  ]);
  expect(html).toContain('<link rel="apple-touch-icon" href="/base/apple-touch-icon.png" sizes="180x180" />');
});

test("params.favicon.path replaces the bundled icons with the configured file", () => {
  const { icons, html, js } = buildSite("params:\n  favicon:\n    path: images/icon.png\n", ["favicon-dark.svg"]);

  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.png" type="image/png" id="favicon-svg" />']);
  expect(html).toContain('<link rel="apple-touch-icon" href="/base/apple-touch-icon.png" sizes="180x180" />');
  // A static favicon-dark.svg must not replace a configured icon without a dark variant.
  expect(js).toContain('const faviconDarkExists = "false" === "true";');
});

test("params.favicon.dark switches the configured icon in dark mode", () => {
  const { icons, js } = buildSite("params:\n  favicon:\n    path: images/icon.PNG\n    dark: images/icon-dark.png\n");

  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.PNG" type="image/png" id="favicon-svg" />']);
  expect(js).toContain('const faviconDarkExists = "true" === "true";');
  expect(js).toContain("const lightFavicon = '/base/images/icon.PNG';");
  expect(js).toContain("const darkFavicon = '/base/images/icon-dark.png';");
});

test("favicon type hint is dropped when the light and dark formats differ", () => {
  const { icons } = buildSite("params:\n  favicon:\n    path: images/icon.png\n    dark: images/icon-dark.svg\n");

  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.png" id="favicon-svg" />']);
});
