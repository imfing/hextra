import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag22aa"];
// TODO: Re-enable once known baseline issues are resolved and tracked.
const DISABLED_RULES = ["color-contrast", "target-size"];
const EXCLUDED_SELECTORS = [
  // Third-party player internals are outside the theme's control and can change
  // independently, while the iframe element itself remains covered by page HTML.
  "iframe[src*=\"youtube.com/embed\"]",
  "iframe[src*=\"youtube-nocookie.com/embed\"]",
];

type Violation = Awaited<
  ReturnType<InstanceType<typeof AxeBuilder>["analyze"]>
>["violations"][number];

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseLocUrlsFromSitemap(xml: string): string[] {
  const locRegex = /<loc>\s*([^<]+?)\s*<\/loc>/gi;
  const urls: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = locRegex.exec(xml)) !== null) {
    urls.push(decodeXmlEntities(match[1]));
  }

  return urls;
}

async function getEnglishPages(baseURL: string): Promise<string[]> {
  const sitemapUrl = `${baseURL}/en/sitemap.xml`;
  const response = await fetch(sitemapUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch sitemap (${response.status} ${response.statusText}) at ${sitemapUrl}`,
    );
  }

  const xml = await response.text();
  const pages = parseLocUrlsFromSitemap(xml)
    .map((url) => {
      try {
        return new URL(url).pathname;
      } catch {
        return url;
      }
    });

  if (pages.length === 0) {
    throw new Error(`Sitemap at ${sitemapUrl} returned no URLs.`);
  }

  return pages;
}

function formatViolation(v: Violation): string {
  return `• ${v.id} (${v.impact}) — ${v.nodes.length} element(s)\n  ${v.help}\n  ${v.helpUrl}`;
}

test("all English pages pass axe-core WCAG AA", async ({ page, baseURL }) => {
  const pages = await getEnglishPages(baseURL!);
  const failures: string[] = [];

  for (const path of pages) {
    await test.step(path, async () => {
      await page.goto(path, { waitUntil: "load" });

      const axe = new AxeBuilder({ page })
        .withTags(WCAG_TAGS)
        .disableRules(DISABLED_RULES);

      for (const selector of EXCLUDED_SELECTORS) {
        axe.exclude(selector);
      }

      const results = await axe.analyze();

      if (results.violations.length === 0) {
        return;
      }

      failures.push(
        `--- ${path} ---\n${results.violations
          .map(formatViolation)
          .join("\n\n")}`,
      );
    });
  }

  expect(
    failures,
    `Accessibility violations found:\n\n${failures.join("\n\n")}`,
  ).toHaveLength(0);
});

for (const key of ["Enter", "ArrowDown"]) {
  test(`Escape closes the language menu opened with ${key}`, async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });

    const switcher = page.locator(".hextra-language-switcher").filter({ visible: true }).first();
    const menu = switcher.locator("xpath=following-sibling::ul");

    await switcher.focus();
    await page.keyboard.press(key);
    await expect(switcher).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(switcher).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await expect(switcher).toBeFocused();
  });
}

for (const focus of ["menu", "button"]) {
  test(`Escape closes the theme menu while the ${focus} has focus`, async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });

    const toggle = page.locator(".hextra-theme-toggle").filter({ visible: true }).first();
    const menu = toggle.locator("xpath=following-sibling::ul");

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("menuitemradio").first()).toBeFocused();

    if (focus === "button") {
      await page.keyboard.press("Shift+Tab");
      await expect(toggle).toBeFocused();
      await expect(menu).toBeVisible();
    }

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  });
}
