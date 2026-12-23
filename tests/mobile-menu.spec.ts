import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("clicking mobile hamburger does not focus command palette search", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/", { waitUntil: "load" });

  const menuButton = page.locator(".hextra-hamburger-menu");
  await expect(menuButton).toBeVisible();

  const searchTrigger = page.locator("[data-search-open]").first();
  await expect(searchTrigger).toBeVisible();
  await expect(
    page.locator(".hextra-sidebar-container .hextra-search-input"),
  ).toHaveCount(0);

  const searchDialog = page.locator("#hextra-search-dialog");
  const searchInput = searchDialog.locator(".hextra-search-input");
  await expect(searchDialog).toHaveJSProperty("open", false);

  await menuButton.click();

  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(searchDialog).toHaveJSProperty("open", false);
  await expect(searchInput).not.toBeFocused();
});

test("mobile sidebar exposes main menu dropdown children", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/", { waitUntil: "load" });

  await page.getByRole("button", { name: "Menu" }).click();

  const sidebar = page.locator("aside.hextra-sidebar-container");
  await expect(sidebar.getByRole("link", { name: "Development ↗" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "v0.10 ↗" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "v0.11 ↗" })).toBeVisible();
});

test("mobile sidebar uses localized page titles for zh-cn docs navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/zh-cn/", { waitUntil: "load" });

  await page.locator(".hextra-hamburger-menu").click();

  const sidebar = page.locator("aside.hextra-sidebar-container");
  const gettingStarted = sidebar.locator('a[href="/zh-cn/docs/getting-started/"]');
  const guide = sidebar.locator('a[href="/zh-cn/docs/guide/"]');
  const organizeFiles = sidebar.locator('a[href="/zh-cn/docs/guide/organize-files/"]');

  await expect(gettingStarted).toBeVisible();
  await expect(gettingStarted).toHaveText("快速开始");
  await expect(guide).toBeVisible();
  await expect(guide).toHaveText("指南");
  await expect(organizeFiles).toBeVisible();
  await expect(organizeFiles).toHaveText("文件组织");
  await expect(gettingStarted).not.toHaveText("Getting Started");
  await expect(guide).not.toHaveText("Guide");
});

test("mobile sidebar falls back to content tree when main menu has no eligible entries", async ({
  page,
}) => {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-mobile-menu-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");

  mkdirSync(join(contentDir, "docs"), { recursive: true });
  mkdirSync(join(contentDir, "donate"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");
  writeFileSync(
    join(siteDir, "hugo.yaml"),
    `title: Test
theme: hextra
menu:
  main:
    - name: Donate
      pageRef: /donate
      weight: 1
    - name: Search
      weight: 2
      params:
        type: search
    - name: GitHub
      weight: 3
      url: "https://github.com/imfing/hextra"
      params:
        icon: github
`,
  );
  writeFileSync(
    join(contentDir, "_index.md"),
    `---
title: Home
cascade:
  type: docs
---
`,
  );
  writeFileSync(
    join(contentDir, "docs", "_index.md"),
    `---
title: Docs
---
`,
  );
  writeFileSync(
    join(contentDir, "docs", "getting-started.md"),
    `---
title: Getting Started
---
`,
  );
  writeFileSync(
    join(contentDir, "donate", "index.md"),
    `---
title: Donate
sidebar:
  exclude: true
---
`,
  );

  try {
    execFileSync(
      "hugo",
      [
        "--source",
        siteDir,
        "--themesDir",
        themesDir,
        "--destination",
        publishDir,
      ],
      { cwd: process.cwd(), stdio: "pipe" },
    );

    const html = readFileSync(join(publishDir, "index.html"), "utf8");
    await page.setContent(html);

    const mobileSidebar = page
      .locator("aside.hextra-sidebar-container ul")
      .filter({ has: page.locator('a[href="/docs/"]') })
      .first();

    await expect(mobileSidebar.locator('a[href="/docs/"]')).toHaveText("Docs");
    await expect(
      mobileSidebar.locator('a[href="/docs/getting-started/"]'),
    ).toHaveText("Getting Started");
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
});

test("mobile sidebar links main menu entries to pages that are not rendered like the navbar does", async ({
  page,
}) => {
  const siteDir = mkdtempSync(join(tmpdir(), "hextra-mobile-menu-"));
  const contentDir = join(siteDir, "content");
  const publishDir = join(siteDir, "public");
  const themesDir = join(siteDir, "themes");

  mkdirSync(join(contentDir, "bundle"), { recursive: true });
  mkdirSync(themesDir);
  symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");
  writeFileSync(
    join(siteDir, "hugo.yaml"),
    `title: Test
theme: hextra
menu:
  main:
    - identifier: topics
      name: Topics
      weight: 1
    - name: Rendered
      pageRef: /rendered
      parent: topics
      weight: 1
    - name: Hidden
      pageRef: /hidden
      parent: topics
      weight: 2
    - name: Bundle
      pageRef: /bundle
      parent: topics
      weight: 3
    - name: Excluded
      pageRef: /excluded
      parent: topics
      weight: 4
`,
  );
  writeFileSync(join(contentDir, "_index.md"), "---\ntitle: Home\n---\n");
  writeFileSync(join(contentDir, "rendered.md"), "---\ntitle: Rendered\n---\n");
  writeFileSync(
    join(contentDir, "hidden.md"),
    "---\ntitle: Hidden\nbuild:\n  render: never\n---\n",
  );
  writeFileSync(
    join(contentDir, "excluded.md"),
    "---\ntitle: Excluded\nbuild:\n  render: never\nsidebar:\n  exclude: true\n---\n",
  );
  writeFileSync(
    join(contentDir, "bundle", "index.md"),
    "---\ntitle: Bundle\nheadless: true\n---\n",
  );

  try {
    execFileSync(
      "hugo",
      [
        "--source",
        siteDir,
        "--themesDir",
        themesDir,
        "--destination",
        publishDir,
      ],
      { cwd: process.cwd(), stdio: "pipe" },
    );

    const html = readFileSync(join(publishDir, "index.html"), "utf8");
    await page.setContent(html);

    // The first list in the sidebar is the mobile-only main menu.
    const topicsGroup = page
      .locator("aside.hextra-sidebar-container ul")
      .first()
      .locator("li")
      .filter({ hasText: "Topics" })
      .first();

    await expect(topicsGroup.locator('a[href="/rendered/"]')).toHaveText(
      "Rendered",
    );
    await expect(topicsGroup.locator('a[href="/hidden"]')).toHaveText(
      "Hidden",
    );
    await expect(topicsGroup.locator('a[href="/bundle"]')).toHaveText(
      "Bundle",
    );
    await expect(topicsGroup.locator('a[href="/excluded"]')).toHaveCount(0);
    await expect(topicsGroup.locator('a[href=""]')).toHaveCount(0);
  } finally {
    rmSync(siteDir, { recursive: true, force: true });
  }
});

for (const fullTree of [undefined, false]) {
  test(`mobile sidebar renders ${fullTree === false ? "only the current branch when fullTree is false" : "the full tree by default"}`, async ({ page }) => {
    const siteDir = mkdtempSync(join(tmpdir(), "hextra-mobile-menu-"));
    const contentDir = join(siteDir, "content");
    const publishDir = join(siteDir, "public");
    const themesDir = join(siteDir, "themes");

    mkdirSync(join(contentDir, "docs", "guide"), { recursive: true });
    mkdirSync(join(contentDir, "docs", "advanced"), { recursive: true });
    mkdirSync(join(contentDir, "blog"), { recursive: true });
    mkdirSync(themesDir);
    symlinkSync(process.cwd(), join(themesDir, "hextra"), "dir");
    const params = fullTree === false ? "params:\n  sidebar:\n    mobile:\n      fullTree: false\n" : "";
    const build = (menu: string) => {
      writeFileSync(join(siteDir, "hugo.yaml"), `title: Test\ntheme: hextra\n${params}${menu}`);
      execFileSync("hugo", ["--source", siteDir, "--themesDir", themesDir, "--destination", publishDir], { cwd: process.cwd(), stdio: "pipe" });
    };
    const pages = {
      "_index.md": "Home",
      "docs/_index.md": "Docs",
      "docs/guide/_index.md": "Guide",
      "docs/guide/install.md": "Install",
      "docs/guide/usage.md": "Usage",
      "docs/advanced/_index.md": "Advanced",
      "docs/advanced/deep.md": "Deep",
      "blog/_index.md": "Blog",
      "blog/post.md": "Post",
    };
    for (const [file, title] of Object.entries(pages)) {
      const type = file.startsWith("docs/") ? "type: docs\n" : "";
      writeFileSync(join(contentDir, file), `---\ntitle: ${title}\n${type}---\n\n## ${title} heading\n`);
    }

    try {
      build(`menu:
  main:
    - name: Docs
      pageRef: /docs
      weight: 1
    - name: Blog
      pageRef: /blog
      weight: 2
  sidebar:
    - name: More
      url: "https://example.com/more"
`);

      const otherBranches = fullTree === false ? 0 : 1;
      const lists = page.locator("aside.hextra-sidebar-container > .hextra-scrollbar > ul");
      // The first list in the sidebar is the mobile-only main menu.
      const mobile = lists.first();
      const toggle = (href: string) =>
        mobile
          .locator(".hextra-sidebar-item")
          .filter({ has: page.locator(`a[href="${href}"]`) })
          .locator("button");

      await page.setContent(readFileSync(join(publishDir, "docs", "guide", "install", "index.html"), "utf8"));

      // Top-level entries, the current branch and its siblings are always there.
      for (const href of ["/docs/", "/blog/", "https://example.com/more", "/docs/guide/", "/docs/advanced/", "/docs/guide/install/", "/docs/guide/usage/", "#install-heading"]) {
        await expect(mobile.locator(`a[href="${href}"]`)).toHaveCount(1);
      }
      await expect(toggle("/docs/")).toHaveCount(1);
      await expect(toggle("/docs/guide/")).toHaveCount(1);

      // Other branches keep their link but lose their children and toggle.
      await expect(mobile.locator('a[href="/docs/advanced/deep/"]')).toHaveCount(otherBranches);
      await expect(mobile.locator('a[href="/blog/post/"]')).toHaveCount(otherBranches);
      await expect(toggle("/docs/advanced/")).toHaveCount(otherBranches);
      await expect(toggle("/blog/")).toHaveCount(otherBranches);

      // The desktop list always has the full tree of the section.
      const desktop = lists.nth(1);
      await expect(desktop.locator('a[href="/docs/advanced/deep/"]')).toHaveCount(1);
      await expect(desktop.locator("button")).toHaveCount(2);

      await page.setContent(readFileSync(join(publishDir, "index.html"), "utf8"));
      await expect(mobile.locator('a[href="/docs/"]')).toHaveCount(1);
      await expect(mobile.locator('a[href="/blog/"]')).toHaveCount(1);
      await expect(mobile.locator('a[href="/docs/guide/"]')).toHaveCount(otherBranches);
      await expect(mobile.locator("button")).toHaveCount(otherBranches * 4);

      // Without a page-backed menu entry, the page tree fallback is limited the same way.
      build("");
      await page.setContent(readFileSync(join(publishDir, "docs", "guide", "install", "index.html"), "utf8"));
      for (const href of ["/docs/", "/blog/", "/docs/guide/usage/", "#install-heading"]) {
        await expect(mobile.locator(`a[href="${href}"]`)).toHaveCount(1);
      }
      await expect(toggle("/docs/")).toHaveCount(1);
      await expect(mobile.locator('a[href="/blog/post/"]')).toHaveCount(otherBranches);
      await expect(toggle("/blog/")).toHaveCount(otherBranches);
    } finally {
      rmSync(siteDir, { recursive: true, force: true });
    }
  });
}
