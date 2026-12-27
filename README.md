# J&G Appliances and HVAC Services: website

A complete, original, mobile-first static site with 19 content pages and a custom not-found page. Designed in solid deep blue, golden yellow and white with a local font system. The site does not rely on Tailwind, GSAP, React, image CDNs, remote fonts or a build server.

## Open the site
1. Extract the ZIP **completely**. Do not open the HTML directly inside a compressed folder.
2. Open **JG-HVAC/index.html** in Chrome, Edge, Firefox or Safari. Keep every folder alongside the homepage.
3. For an HTTP preview, open a terminal inside JG-HVAC and run `python3 -m http.server 8000`, then go to `http://localhost:8000`. This is optional; the committed pages work without a build step.

## GitHub Pages
1. Create a repository, for example `jg-hvac`. Upload **the contents of JG-HVAC**, including its subfolders and the hidden `.nojekyll` file, rather than nesting JG-HVAC inside another directory.
2. In repository Settings → Pages, choose **Deploy from a branch**, select main and /(root), then Save.
3. When GitHub completes deployment, use the Pages URL shown in Settings. Relative links and local assets work under a repository subpath.
4. Review the preview locally first. GitHub Pages sites may be publicly accessible even when noindex is enabled. No passwords or personal customer data should be committed.

The website has not been published or pushed to a repository by this delivery. The optional QA workflow runs on pushes and pull requests; it does not deploy.

## Content and navigation

- Home: controlled 3-slide hero with original local 3D equipment motion, an optional swipeable service picker, quick service selection, 6 service families, trust/assessment process, work photography, postal checker and FAQ.
- Services hub; 9 individual service pages: furnaces, AC, heat pumps/ductless, water heaters, thermostats, appliance repair, stoves/ranges, microwaves, gas/electric dryers.
- Our work: categorized jobsite photographs, an enlarged image viewer with keyboard controls.
- About, Service Area, Request Service, Help, Privacy, Terms and custom 404.

The final brand name is taken from the provided business document. Services and telephone-support language reflect that brief. No invented reviews, client counts, prices, warranty periods, or licensing claims are used. Exact service area, support/dispatch policy, contacts and commercial terms require owner review.

## Preview versus commercial launch

**As delivered, launchReady is false.** The service request produces an optional plain-text download and explicitly says nothing was sent. The postal checker validates Canadian postal codes, not actual service coverage until the owner confirms the prefixes. Preview pages carry noindex; there is no analytics or third-party booking integration. This is intentional.

Edit `site-settings.json` only after confirming the following:
- businessName / shortName: public business identity (brand mark and copy already use J&G).
- market and marketConfirmed: actual service region, not an inferred location.
- phone / email: verified public business contact details.
- domain: full HTTPS URL, including GitHub repository path when applicable; no trailing slash needed.
- phoneSupport24h: distinguish phone availability from technician dispatch and do not promise an emergency visit without approval.
- serviceAreaConfirmed / servicePostalPrefixes: actual Canadian FSA prefixes (the first three characters).
- bookingEndpoint: approved credential-free HTTPS service intake endpoint.
- showRegistration / registrationNumber / registrationUrl, reviewUrl: only verified and approved optional claims/links.
- launchReady: set true **only after** content and end-to-end delivery have been verified.

Then run `python3 tools/build.py` using Python 3.12+ to regenerate the static HTML, public runtime configuration, sitemap and robots file. The builder blocks launchReady if critical public settings are missing. Commit the regenerated files. No Python is needed by website visitors.

The preview 404 is relative when no deployed domain is known. Once the deployed URL is configured, the generated 404 includes a correct absolute base URL so links work even when GitHub serves it at an arbitrary missing nested path.

## Service intake contract

GitHub Pages is static hosting: it cannot itself receive, validate, store or email requests. Select an owner-approved form provider or backend. The live client uses HTTPS JSON POST with:
`service, serviceLabel, postal, timing, issue, name, preference, phone, email, consent`.

The endpoint must support the site's origin and CORS preflight, validate every input on the server, use spam/rate protections, apply access/retention controls, and deliver to the approved contact recipient. Respond with a successful 2xx and, if JSON, do not return `{ "ok": false }` for accepted submissions. Delivery errors retain form data on the screen. A successful submission means request received, NOT appointment confirmed. Arrange durable queueing/idempotency or duplicate handling server-side, including timed-out responses. A backend or inbox has not been connected or tested against a real provider.

No API keys or passwords may be placed in these public files. Keep contact details, user inquiries, logs and customer photos approved for publication separate from sensitive records.

## Contact form

The Contact page (`contact/index.html`, template `contact_page()` in `tools/build.py`) uses Netlify Forms and does not depend on `launchReady` or `bookingEndpoint`. Netlify detects the form named `contact` when the site deploys; messages then appear under Forms in the Netlify project. It only delivers when the site is hosted on Netlify: on GitHub Pages or a local server, sending shows an error and keeps the visitor's text. Keep the field names stable, because renaming one hides its older data in the Netlify dashboard.

## Testing

- `python3 tests/verify_site.py` checks all HTML documents, target links, referenced files, metadata, JSON-LD, ID/ARIA references and preview index state.
- `node --test tests/core.test.cjs tests/experience.test.cjs` tests request normalization and validation, consent, service coverage and endpoint scheme.
- Optional browser regression tests: install Node.js and then run `npm install`, `npx playwright install chromium`, and `npm run test:browser`. The test uses a local HTTP server under a repository subpath and synthetic data. The live endpoint test is intercepted; it will not send actual requests.
- The GitHub Actions QA workflow performs these checks in an environment with an installed browser. Review its results before publishing.
- See QA_REPORT.md for what was and was not executed here.

## Files you may edit
`tools/build.py` contains the page and service content templates; `assets/css/site.css` contains the visual system and responsive styles; `assets/js/site.js` contains the original interactions; `assets/js/experience.js` contains the swipe state machine, 3D player and photo panel cuts; `assets/css/brand.css` contains the revised blue/yellow design; `assets/js/request-core.js` contains reusable validation. The HTML pages are already generated, so editing them directly is possible, but regenerating will overwrite manual HTML edits. Keep image dimensions in `tools/image-dimensions.json` updated if replacing photographs.

## Before publishing
Verify the business details, actual service geography, dispatch scope, registration/insurance if displayed, photo permissions, privacy/terms, actual lead delivery, device/browser and accessibility testing, and the final domain. Confirm that phone calls and emails reach the business, and test successful and failed form submissions. Then check Search Console, sitemap indexing, real search impressions, received leads and conversion. Add verified review links and optionally analytics only following owner approval and privacy review.

## Version 2 brand and motion

See BRAND_AND_DESIGN.md for the original logo, palette, audit fixes, reference sites and motion decisions. Files in assets/brand/ are reusable brand assets. The local 3D video starts once when visible on standard-motion devices and can be paused or replayed with its 3D button. It has no audio. The carousel has separate controls. All content stays available without the optional visual effects.
