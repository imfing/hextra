import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

type SiteOptions = {
  staticFiles?: string[];
  content?: Record<string, string>;
  environment?: string;
};

function createSite(config: string, { staticFiles = [], content = {} }: SiteOptions = {}) {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-favicon-"));
  const themesDir = join(siteDir, "themes");

  mkdirSync(join(siteDir, "content"), { recursive: true });
  mkdirSync(join(siteDir, "static"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");

  writeFileSync(join(siteDir, "hugo.yaml"), `title: Test\nbaseURL: https://example.org/base/\ntheme: hextra\n${config}`);
  for (const [file, body] of Object.entries({ "_index.md": "---\ntitle: Home\n---\n", ...content })) {
    writeFileSync(join(siteDir, "content", file), body);
  }
  for (const file of staticFiles) {
    writeFileSync(join(siteDir, "static", file), "<svg xmlns='http://www.w3.org/2000/svg'/>");
  }
  return siteDir;
}

function runHugo(siteDir: string, args: string[]) {
  const result = spawnSync("hugo", ["--source", siteDir, "--themesDir", join(siteDir, "themes"), "--destination", join(siteDir, "public"), ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
  return result.stdout + result.stderr;
}

function buildSite(config: string, options: SiteOptions = {}) {
  const siteDir = createSite(config, options);
  try {
    const log = runHugo(siteDir, ["--environment", options.environment ?? "development"]);
    const html = readFileSync(join(siteDir, "public", "index.html"), "utf8");
    return { icons: html.match(/<link rel="icon[^>]*>/g) ?? [], html, log };
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
}

test("favicon links default to the bundled theme icons", () => {
  const { icons, html, log } = buildSite("");

  expect(icons).toEqual([
    '<link rel="icon" href="/base/favicon.ico" sizes="32x32" />',
    '<link rel="icon" href="/base/favicon.svg" type="image/svg+xml" id="favicon-svg" />',
    '<link rel="icon" href="/base/favicon-16x16.png" type="image/png" sizes="16x16" />',
    '<link rel="icon" href="/base/favicon-32x32.png" type="image/png" sizes="32x32" />',
  ]);
  expect(html).toContain('<link rel="apple-touch-icon" href="/base/apple-touch-icon.png" sizes="180x180" />');
  expect(log).not.toContain("params.favicon");
});

test("a static favicon-dark.svg becomes the dark variant of the bundled icon", () => {
  const { icons } = buildSite("", { staticFiles: ["favicon-dark.svg"] });

  expect(icons).toContain('<link rel="icon" href="/base/favicon.svg" type="image/svg+xml" id="favicon-svg" data-dark-href="/base/favicon-dark.svg" />');
});

test("params.favicon.path replaces the bundled icons with the configured file", () => {
  const { icons, html } = buildSite("params:\n  favicon:\n    path: images/icon.png\n", { staticFiles: ["favicon-dark.svg"] });

  // A static favicon-dark.svg must not replace a configured icon without a dark variant.
  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.png" type="image/png" id="favicon-svg" />']);
  expect(html).toContain('<link rel="apple-touch-icon" href="/base/apple-touch-icon.png" sizes="180x180" />');
});

test("params.favicon.dark is set on the configured icon link", () => {
  const { icons } = buildSite("params:\n  favicon:\n    path: images/icon.PNG\n    dark: images/icon-dark.png\n");

  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.PNG" type="image/png" id="favicon-svg" data-dark-href="/base/images/icon-dark.png" />']);
});

test("favicon type hint is dropped when the light and dark formats differ", () => {
  const { icons } = buildSite("params:\n  favicon:\n    path: images/icon.png\n    dark: images/icon-dark.svg\n");

  expect(icons).toEqual(['<link rel="icon" href="/base/images/icon.png" id="favicon-svg" data-dark-href="/base/images/icon-dark.svg" />']);
});

test("favicon paths with an apostrophe build with the minified core script", () => {
  const { icons } = buildSite(`params:\n  favicon:\n    path: "img/it's.png"\n    dark: "img/it's-dark.png"\n`, { environment: "production" });

  expect(icons).toHaveLength(1);
  expect(icons[0]).toContain(`href="/base/img/it%27s.png"`);
});

test("favicon settings that are ignored log a warning", () => {
  expect(buildSite("params:\n  favicon: images/icon.png\n").log).toContain("params.favicon is ignored because it is not a map");
  expect(buildSite("params:\n  favicon:\n    dark: images/icon-dark.png\n").log).toContain("params.favicon.dark is ignored because params.favicon.path is not set");
});

test.describe("favicon dark mode switch", () => {
  let siteDir: string;

  test.beforeAll(() => {
    siteDir = createSite(
      [
        "defaultContentLanguage: en",
        "params:",
        "  favicon:",
        "    path: img/en.png",
        "    dark: img/en-dark.png",
        "languages:",
        "  en:",
        "    weight: 1",
        "  fa:",
        "    weight: 2",
        "    params:",
        "      favicon:",
        "        path: img/fa.png",
        "        dark: ''",
        "",
      ].join("\n"),
      { content: { "_index.fa.md": "---\ntitle: Fa\n---\n" }, staticFiles: ["favicon-dark.svg"] }
    );
    runHugo(siteDir, ["--environment", "production"]);
  });

  test.afterAll(() => {
    rmSync(siteDir, { recursive: true, force: true });
  });

  for (const [path, light, dark] of [
    ["", "/base/img/en.png", "/base/img/en-dark.png"],
    ["fa/", "/base/img/fa.png", "/base/img/fa.png"],
  ]) {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`page /${path} shows its own favicon in ${colorScheme} mode`, async ({ browser }) => {
        const context = await browser.newContext({ colorScheme });
        const page = await context.newPage();
        await page.route("https://example.org/**", (route) => {
          let file = join(siteDir, "public", decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/base\//, "")));
          if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
          if (!existsSync(file)) return route.fulfill({ status: 404, body: "" });
          const contentType = file.endsWith(".html") ? "text/html" : file.endsWith(".js") ? "application/javascript" : "text/plain";
          return route.fulfill({ status: 200, body: readFileSync(file), contentType });
        });

        await page.goto(`https://example.org/base/${path}`);
        await expect(page.locator("#favicon-svg")).toHaveAttribute("href", colorScheme === "dark" ? dark : light);
        await context.close();
      });
    }
  }
});
