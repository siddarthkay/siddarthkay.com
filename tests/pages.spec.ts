import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "fs";
import { resolve } from "path";

/** Read a pre-rendered HTML file and check for a substring */
function readDistHtml(route: string): string {
  const file =
    route === "/"
      ? resolve("dist/index.html")
      : resolve(`dist${route}/index.html`);
  return readFileSync(file, "utf-8");
}

test.describe("Homepage", () => {
  test("renders hero with single h1", async ({ page }) => {
    await page.goto("/");
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Siddarth");
    await expect(h1).toContainText("Kumar");
  });

  test("renders all sections", async ({ page }) => {
    await page.goto("/");
    for (const id of ["about", "vitals", "experience", "projects", "writing", "contact"]) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });

  test("has correct meta tags", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Siddarth Kumar/);
    const desc = page.locator('meta[name="description"]');
    await expect(desc).toHaveAttribute("content", /infrastructure/i);
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", "https://siddarthkay.com/");
  });

  test("navigation links work", async ({ page }) => {
    await page.goto("/");
    await page.click('a[href="/uses"]');
    await expect(page).toHaveURL("/uses");
  });
});

test.describe("Now playing", () => {
  const track = {
    title: "Windowlicker",
    artists: ["Aphex Twin", "Guest"],
    album: "Windowlicker EP",
    albumArtUrl: "https://i.scdn.co/image/test-cover",
    url: "https://open.spotify.com/track/test-track",
  };
  const pixel = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  );

  /** Open the home page with the API answering `answer`, or failing when it is null. */
  async function openMusicSection(page: Page, answer: unknown) {
    await page.route("https://api.siddarthkay.com/**", (route) =>
      answer === null
        ? route.abort()
        : route.fulfill({ json: answer, headers: { "access-control-allow-origin": "*" } }),
    );
    await page.route("https://i.scdn.co/**", (route) => route.fulfill({ contentType: "image/png", body: pixel }));
    await page.goto("/");
    await page.locator("#music").scrollIntoViewIfNeeded();
  }

  test("shows the track that is playing, linked to Spotify", async ({ page }) => {
    await openMusicSection(page, { isPlaying: true, track });

    const card = page.getByTestId("now-playing");
    await expect(card).toContainText("Now playing");
    await expect(card).toContainText("Windowlicker");
    await expect(card).toContainText("Aphex Twin, Guest");

    const link = card.getByRole("link", { name: /Listen on Spotify/ });
    await expect(link).toHaveAttribute("href", track.url);
    await expect(card.getByRole("img", { name: "Cover of Windowlicker EP" })).toBeVisible();
  });

  test("shows the last track when nothing is playing", async ({ page }) => {
    await openMusicSection(page, { isPlaying: false, track });

    const card = page.getByTestId("now-playing");
    await expect(card).toContainText("Last played");
    await expect(card).not.toContainText("Now playing");
  });

  test("says so when there is no track to show", async ({ page }) => {
    await openMusicSection(page, { isPlaying: false, track: null });

    const card = page.getByTestId("now-playing");
    await expect(card).toHaveAttribute("data-state", "unavailable");
    await expect(card).toContainText("Off air");
  });

  test("says so when the API is down", async ({ page }) => {
    await openMusicSection(page, null);

    const card = page.getByTestId("now-playing");
    await expect(card).toHaveAttribute("data-state", "unavailable");
    await expect(card).toContainText("Off air");
    await expect(card.getByRole("link")).toHaveCount(0);
  });

  test("keeps the same size in every state", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const wordy = {
      ...track,
      title: "The Sound of Someone Slowly Realising the Build Has Been Red for Three Days",
      artists: ["An Extremely Long Artist Name Orchestra", "Featuring Guest"],
    };

    const sizes: string[] = [];
    for (const answer of [{ isPlaying: true, track }, { isPlaying: false, track: wordy }, null]) {
      await page.unrouteAll();
      await openMusicSection(page, answer);
      const card = page.getByTestId("now-playing");
      await expect(card).not.toHaveAttribute("data-state", "loading");
      const box = await card.boundingBox();
      sizes.push(`${Math.round(box!.width)}x${Math.round(box!.height)}`);
    }
    expect(new Set(sizes).size, `sizes were ${sizes.join(", ")}`).toBe(1);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test("has no embedded playlist", async ({ page }) => {
    await openMusicSection(page, { isPlaying: true, track });

    await expect(page.getByTestId("now-playing")).toHaveAttribute("data-state", "ready");
    await expect(page.locator("#music iframe")).toHaveCount(0);
  });

  test("does not turn an unsafe link from the API into a link", async ({ page }) => {
    await openMusicSection(page, { isPlaying: true, track: { ...track, url: "javascript:alert(1)" } });

    const card = page.getByTestId("now-playing");
    await expect(card).toContainText("Windowlicker");
    await expect(card.getByRole("link")).toHaveCount(0);
  });

  test("pre-rendered HTML carries the loading card, not a track or an outage", () => {
    const html = readDistHtml("/");
    expect(html).toContain('data-testid="now-playing" data-state="loading"');
    expect(html).not.toContain('data-state="ready"');
    expect(html).not.toContain('data-state="unavailable"');
  });
});

test.describe("Blog index", () => {
  test("renders post list", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.locator("h1")).toContainText("All posts");
    const posts = page.locator("a[href^='/blog/']");
    await expect(posts.first()).toBeVisible();
    expect(await posts.count()).toBeGreaterThanOrEqual(5);
  });

  test("has correct meta tags", async ({ page }) => {
    await page.goto("/blog");
    await expect(page).toHaveTitle(/Blog/);
  });

  test("pre-rendered HTML has correct canonical", () => {
    const html = readDistHtml("/blog");
    expect(html).toContain('href="https://siddarthkay.com/blog/"');
  });
});

test.describe("Blog post", () => {
  test("renders article content", async ({ page }) => {
    await page.goto("/blog/react-native-nim");
    await expect(page.locator("h1")).toBeVisible();
    const prose = page.locator(".prose-blog");
    await expect(prose).toBeAttached();
    const h2s = prose.locator("h2");
    expect(await h2s.count()).toBeGreaterThan(0);
  });

  test("headings have anchor IDs", async ({ page }) => {
    await page.goto("/blog/react-native-nim");
    const h2s = page.locator(".prose-blog h2[id]");
    expect(await h2s.count()).toBeGreaterThan(0);
    const id = await h2s.first().getAttribute("id");
    expect(id).toBeTruthy();
    expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  test("does not scroll sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/blog/ios-27-uiscene-launch-crash");
    await expect(page.locator(".prose-blog")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test("pre-rendered HTML has article structured data", () => {
    const html = readDistHtml("/blog/react-native-nim");
    expect(html).toContain('"@type": "Article"');
    expect(html).toContain('"datePublished"');
  });

  test("pre-rendered HTML has per-post OG image", () => {
    const html = readDistHtml("/blog/react-native-nim");
    expect(html).toContain("/og/react-native-nim.png");
  });
});

test.describe("Uses page", () => {
  test("renders tool categories", async ({ page }) => {
    await page.goto("/uses");
    await expect(page.locator("h1")).toContainText("What I use");
    const categories = page.locator("[id] .label-mono");
    expect(await categories.count()).toBeGreaterThan(0);
  });

  test("has correct meta tags", async ({ page }) => {
    await page.goto("/uses");
    await expect(page).toHaveTitle(/Uses/);
  });

  test("pre-rendered HTML has correct canonical", () => {
    const html = readDistHtml("/uses");
    expect(html).toContain('href="https://siddarthkay.com/uses/"');
  });
});

test.describe("404 page", () => {
  test("renders for unknown routes", async ({ page }) => {
    await page.goto("/this-does-not-exist");
    await expect(page.locator("text=404.")).toBeVisible();
    await expect(page.locator("text=Page Not Found")).toBeVisible();
  });

  test("has navigation links back to the site", async ({ page }) => {
    await page.goto("/this-does-not-exist");
    const main = page.locator("main");
    await expect(main.locator('a[href="/"]')).toBeVisible();
    await expect(main.locator('a[href="/blog"]')).toBeVisible();
    await expect(main.locator('a[href="/uses"]')).toBeVisible();
  });
});

test.describe("No lazy chunk loading", () => {
  test("client-side navigation does not fetch additional JS", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Track new JS requests during SPA navigation
    const newJsRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().endsWith(".js")) newJsRequests.push(req.url());
    });

    // Navigate via links (SPA navigation, no full page reload)
    await page.click('a[href="/uses"]');
    await expect(page.locator("h1")).toContainText("What I use");

    await page.click('a[href="/blog"]');
    await expect(page.locator("h1")).toContainText("All posts");

    await page.click('a[href="/blog/react-native-nim"]');
    await expect(page.locator("h1")).toBeVisible();

    expect(newJsRequests.length).toBe(0);
  });
});

test.describe("SEO essentials", () => {
  const routes = ["/", "/blog", "/uses", "/blog/react-native-nim"];

  for (const route of routes) {
    test(`${route} has OG tags`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        "content",
        /.+/
      );
      await expect(
        page.locator('meta[property="og:description"]')
      ).toHaveAttribute("content", /.+/);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        /^https:\/\/siddarthkay\.com\/og\/.+\.png$/
      );
      await expect(
        page.locator('meta[name="twitter:card"]')
      ).toHaveAttribute("content", /summary/);
    });
  }

  test("robots.txt is served", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("Sitemap:");
    expect(body).toContain("User-agent:");
  });

  test("sitemap.xml is served and valid", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("<urlset");
    expect(body).toContain("siddarthkay.com");
    expect(body).toContain("/blog/react-native-nim");
  });
});
