import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { Browser } from "./browser";

const baseUrl = inject("baseUrl");
const browser = new Browser();

beforeAll(async () => {
  await browser.open(baseUrl);
});

afterAll(async () => {
  await browser.close();
});

describe("public site and admin panel (production build, seeded database)", () => {
  it("lists the seeded solutions with stage, status and approval progress", async () => {
    await browser.waitForText("3 of 6 elements approved"); // streamed content, not the Suspense fallback
    await browser.screenshot("01-public-site");
    expect(await browser.title()).toBe("Cloud Solution Approval");
    expect(await browser.count("main li")).toBe(3);

    const body = await browser.text("main");
    expect(body).toMatch(/Atlas Ledger\s+Pending\s+Nimbus Forge Ltd\. · MVP[\s\S]*3 of 6 elements approved/);
    expect(body).toMatch(/Harbor Gate\s+Approved\s+Nimbus Forge Ltd\. · Production[\s\S]*4 of 4 elements approved/);
    expect(body).toMatch(/Kestrel Insights\s+Pending\s+Cirrus Lane Systems · POC[\s\S]*0 of 5 elements approved/);
    expect(await browser.errors()).toBe("");
  });

  it("navigates to the admin panel, which shows every element with its status", async () => {
    await browser.clickRole("link", "Admin panel →");
    await browser.waitForUrl("**/admin");
    await browser.waitForText("Managed PostgreSQL");
    await browser.screenshot("02-admin-panel");

    expect(await browser.title()).toBe("Admin · Cloud Solution Approval");
    expect(await browser.count("main table")).toBe(3); // React streaming leaves empty <table hidden> under <body>
    expect(await browser.count("main tbody tr")).toBe(15);
    const main = await browser.text("main");
    expect(main).toContain("Nimbus Forge Ltd. · Stage: MVP");
    expect(main).toMatch(/Managed PostgreSQL\s+Cloud component\s+16\.4\s+Approved/);
    expect(main).toMatch(/Time-series Database\s+Cloud component\s+2\.9\s+Rejected/);
    expect(main).toMatch(/Cloud Architect\s+Team role\s+—\s+Pending/);
    expect(await browser.errors()).toBe("");
  });

  it("links back to the public site", async () => {
    await browser.clickRole("link", "View public site");
    await browser.waitForText("3 of 6 elements approved");
    await browser.screenshot("03-public-site-after-navigating-back");

    expect(new URL(await browser.url()).pathname).toBe("/");
  });
});

describe("HTTP responses", () => {
  it("send the baseline security headers and no X-Powered-By", async () => {
    for (const path of ["/", "/admin"]) {
      const response = await fetch(new URL(path, baseUrl));

      expect(response.status).toBe(200);
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      expect(response.headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(response.headers.get("permissions-policy")).toContain("camera=()");
      expect(response.headers.has("x-powered-by")).toBe(false);
    }
  });

  it("answers an unknown route with 404", async () => {
    const response = await fetch(new URL("/no-such-page", baseUrl));

    expect(response.status).toBe(404);
  });
});
