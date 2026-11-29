# CMU Maps app link rollout

A supported HTTPS room, building, floor, coordinate, or directions link can open
a verified native installation. On the mobile website, eligible links offer
the platform store or **Continue on web**. Either action or Escape dismisses the
invitation for the tab session. After installation, tap the original link again.
Deferred deep linking and installed-app detection are outside this change.

## Pre-merge checklist for the PR description

- [ ] Open the [App Store listing](https://apps.apple.com/app/id6839466073) as a
      public user in the intended regions and confirm the app is installable.
- [ ] Open the [Google Play listing](https://play.google.com/store/apps/details?id=org.scottylabs.cmumaps)
      as a public user in the intended regions and confirm the app is installable.
- [ ] Inspect a signed iOS release for application identifier
      `FZJR627CZ7.org.scottylabs.cmumaps` and associated domain
      `applinks:cmumaps.com`. Verify an actual Play release has package
      `org.scottylabs.cmumaps` and an auto-verified HTTPS intent filter.
- [ ] Compare fingerprints in Play Console with certificates used on supported
      Play installations. The checked-in file uses the owner-supplied Play-generated
      fingerprint beginning `B2:E3`. Establish whether the `BF:40` and `97:C1`
      fingerprints also sign supported installations before adding them. Exclude
      upload keys and retain existing supported signing certificates.
- [ ] Build the website and run its type checks and Bun tests. The endpoint tests
      use the built `dist` directory.

A signed binary that lacks the required native declarations needs a new native
build. Website deploys and OTA updates cannot update those declarations.

A signed-out US endpoint check returned HTTP 404 for both stores. Keep the
public availability items open until a reviewer confirms the intended regions.

## Railway deployment and production checks

The public origin currently responds through Cloudflare and Railway. On the
**website** service serving `cmumaps.com`, keep the monorepo root as the build
context and set the Railway Config File to `/apps/web/railway.toml`. If that
service uses dashboard commands instead, set the build command to
`bun run --filter @cmumaps/web build` and the start command to
`bun apps/web/scripts/serve.ts`. The start command consumes Railway's `PORT`
and serves `apps/web/dist`. Confirm that container builds copy the server entry
point and hidden `dist/.well-known` directory. Deploy the website and purge any
cached HTML responses for these two paths if necessary. See the
[Railway config-as-code guide](https://docs.railway.com/config-as-code).

Verify the status, headers and JSON directly. Use GET without following redirects.

```sh
curl -i https://cmumaps.com/.well-known/apple-app-site-association
curl -i https://cmumaps.com/.well-known/assetlinks.json
```

Each must return HTTP 200 with `Content-Type: application/json`, no redirect or
authentication, and a body matching the deployed verification document. Refresh
`/CUC-222B`, a building, a floor, coordinates, and a directions link such as
`/CUC-222B?src=user&dst=CUC-222B&floor=CUC-2` in the browser.

## Physical-device acceptance after deployment

- On signed iOS and Play-installed Android builds, tap a room and a directions
  HTTPS link from another app with CMU Maps both closed and running. Check that
  the intended target appears. Confirm the OS reports the domain as verified.
- With the app removed, tap those same links on iOS and Android. Check the correct
  store destination, **Continue on web**, and that the linked map state survives.
  Refresh and change routes in the same tab, then open a fresh tab independently.
- Check keyboard focus, Escape, focus restoration, and that the login modal takes
  precedence. Check desktop, the plain homepage, and unrelated paths.
- Try a browser with app-opening disabled and an in-app browser that keeps links
  in the web view. Verify web fallback even when the app is installed.

See [Apple's Universal Links diagnostics](https://developer.apple.com/documentation/technotes/tn3155-debugging-universal-links)
and [Android's domain-verification guide](https://developer.android.com/training/app-links/verify-applinks).

## Rollback

Remove the popup mount from `App.tsx` to disable the web invitation while keeping
map routes and verified links. For an association rollback, restore the previous
verified JSON and check both public endpoints again. OS and CDN caches can delay
the effect of association changes. Reverting the Railway start command can also
restore the prior SPA fallback, including its HTML responses at verification URLs.
