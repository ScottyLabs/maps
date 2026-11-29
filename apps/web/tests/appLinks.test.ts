import { expect, test } from "bun:test";
import { resolve } from "node:path";
import { createWebHandler } from "../scripts/serve.ts";
import {
  createSessionDismissal,
  getStoreUrl,
  shouldShowInstallPrompt,
  storeUrls,
} from "../src/components/app-install/installPrompt.ts";
import { destinationLocation, isInstallLink } from "../src/utils/mapLink.ts";

const buildings = { CUC: { floors: ["2", "LL"] }, DH: { floors: ["1"] } };

function eligible(link: string) {
  const { pathname, searchParams } = new URL(link, "https://cmumaps.com");
  return isInstallLink(
    pathname,
    {
      src: searchParams.get("src"),
      dst: searchParams.get("dst"),
      floor: searchParams.get("floor"),
    },
    buildings,
  );
}

test.each([
  "/CUC",
  "/CUC-2",
  "/CUC-222B",
  "/40.443,-79.943",
  "/40.443%2C-79.943",
  "/?floor=CUC-LL",
  "/?src=user&dst=CUC-222B&floor=CUC-2",
  "/CUC-2?src=DH&dst=floor%3ACUC-2",
])("offers the app for %s", (link) => {
  expect(eligible(link)).toBe(true);
});

test.each([
  "/",
  "/events/123",
  "/help",
  "/assets/index.js",
  "/MISSING",
  "/CUC-999",
  "/CUC-222B/extra",
  "/92,0",
  "/?dst=CUC",
  "/?src=user&dst=%2Fhelp",
])("keeps %s on the web", (link) => {
  expect(eligible(link)).toBe(false);
});

test("destination normalization carries through every query parameter and fragment", () => {
  const search = "?src=user&dst=floor%3ACUC-2&floor=CUC-2&other=1";
  expect(destinationLocation("floor:CUC-2", search, "#map")).toEqual({
    pathname: "/CUC-2",
    search,
    hash: "#map",
  });
});

test("only supported mobile devices get a store and login takes precedence", () => {
  const desktop = {
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    platform: "MacIntel",
    maxTouchPoints: 0,
  };
  expect(getStoreUrl(desktop)).toBeNull();
  expect(getStoreUrl({ ...desktop, maxTouchPoints: 5 })).toBe(storeUrls.ios);
  expect(
    getStoreUrl({
      ...desktop,
      platform: "iPhone",
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    }),
  ).toBe(storeUrls.ios);
  expect(
    getStoreUrl({
      ...desktop,
      platform: "Linux armv8l",
      userAgent:
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/129.0.0.0 Mobile Safari/537.36",
    }),
  ).toBe(storeUrls.android);
  expect(
    getStoreUrl({ ...desktop, userAgent: "Unknown Mobile", platform: "" }),
  ).toBeNull();
  expect(shouldShowInstallPrompt(null, true, false, false)).toBe(false);
  expect(shouldShowInstallPrompt(storeUrls.ios, false, false, false)).toBe(
    false,
  );
  expect(shouldShowInstallPrompt(storeUrls.ios, true, true, false)).toBe(false);
  expect(shouldShowInstallPrompt(storeUrls.ios, true, false, true)).toBe(false);
  expect(shouldShowInstallPrompt(storeUrls.ios, true, false, false)).toBe(true);
});

test("dismissal survives a reload in this tab and stays local when storage throws", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const session = createSessionDismissal(() => storage);
  expect(session.isDismissed()).toBe(false);
  session.dismiss();
  expect(createSessionDismissal(() => storage).isDismissed()).toBe(true);

  const unavailable = createSessionDismissal(() => {
    throw new Error("storage unavailable");
  });
  expect(unavailable.isDismissed()).toBe(false);
  unavailable.dismiss();
  expect(unavailable.isDismissed()).toBe(true);
});

const serve = createWebHandler(resolve(import.meta.dir, "../dist"));

test("built verification documents are served as JSON ahead of the SPA", async () => {
  const apple = await serve(
    new Request("https://cmumaps.com/.well-known/apple-app-site-association"),
  );
  const android = await serve(
    new Request("https://cmumaps.com/.well-known/assetlinks.json"),
  );
  for (const response of [apple, android]) {
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.has("location")).toBe(false);
  }
  expect((await apple.json()).applinks.details).toEqual([
    expect.objectContaining({
      appIDs: ["FZJR627CZ7.org.scottylabs.cmumaps"],
      components: expect.arrayContaining([
        { "/": "/", "?": { src: "?*", dst: "?*" } },
      ]),
    }),
  ]);
  expect(await android.json()).toEqual([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "org.scottylabs.cmumaps",
        sha256_cert_fingerprints: [
          "B2:E3:F7:FD:48:C8:00:A8:D2:FA:E4:31:CB:B3:CF:5C:A6:6E:AF:BE:EF:77:AD:77:F3:54:99:31:DD:D3:C7:35",
        ],
      },
    },
  ]);
  expect(
    (await serve(new Request("https://cmumaps.com/.well-known/missing")))
      .status,
  ).toBe(404);
});

test.each([
  "/CUC",
  "/CUC-2",
  "/CUC-222B",
  "/40.4,-79.9",
  "/?src=user&dst=CUC-222B&floor=CUC-2",
])(
  "direct request or reload of %s gets the SPA without a redirect",
  async (path) => {
    const response = await serve(new Request(`https://cmumaps.com${path}`));
    expect(response.status).toBe(200);
    expect(response.headers.has("location")).toBe(false);
    expect(await response.text()).toContain('id="root"');
  },
);
