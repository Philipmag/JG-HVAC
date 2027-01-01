# J&G Appliances and HVAC Services: website

Static site with 19 pages and a not-found page. Plain HTML, CSS and JavaScript, with no runtime dependencies, remote fonts or tracking.

- Preview: https://jg-hvac.netlify.app/ (Netlify, `noindex`)
- Permanent domain, not connected yet: https://jghvacapp.ca

## Making changes

1. Edit `site-settings.json` for business details and reviews, or `tools/build.py` for page content.
2. Run `python3 tools/build.py` (Python 3.12 or newer). It regenerates the HTML, `assets/js/config.js`, `_headers`, `robots.txt` and, once launched, `sitemap.xml`.
3. Commit the regenerated files. Do not edit the HTML directly: the next build overwrites it.

Styles are in `assets/css/brand.css` (current design) and `assets/css/site.css` (base). Interactions are in `assets/js/site.js` and `assets/js/experience.js`. Form validation is in `assets/js/request-core.js`.

**Project photos.** Add a `.webp` and a `-sm.webp` (up to 640 px wide) to `assets/images/`, their sizes to `tools/image-dimensions.json`, and one line to `GALLERY` in `tools/build.py`. The home page slideshow and the Our work gallery both use that list.

**Reviews.** Copy a review word for word from the Google listing into `reviews` in `site-settings.json`. Do not edit the wording or add reviews from anywhere else without permission. Ratings are deliberately left out of the structured data, because Google does not allow a business to mark up reviews of itself on its own site.

## Visit calendar

Visitors pick one day, or a first and last day, on the Request service page. Days that cannot be booked stay visible but crossed out. A choice is a request: it does not reserve the day, and other visitors can pick it too, until the owner blocks it.

**Blocking days from a phone (recommended).** The function in `netlify/functions/availability.mjs` reads a Google Calendar:

1. In Google Calendar, create a separate calendar named "Unavailable". Every event on it blocks each day it touches, so do not use a personal calendar. Repeating events work.
2. In that calendar's settings, copy the "Secret address in iCal format".
3. In Netlify, add it as the environment variable `JG_UNAVAILABLE_ICS_URL`, then redeploy. Never put the address in this repository.

Google can take a while to refresh that address after an event changes, so call the customer if a same-day clash comes in. The website receives only dates, never event titles.

**Fixed rules** are in `booking` in `site-settings.json`: `minNoticeDays` (1 means today cannot be booked online), `windowDays` (how far ahead), `closedWeekdays` (0 is Sunday, 6 is Saturday) and `closedDates` (such as `"2027-07-01"`). Rebuild after a change.

## Forms

Both forms use Netlify Forms: `service-request` and `contact`. They post to `/` and show a confirmation only if Netlify answers with a success status. Netlify answers 404 for a form it does not recognise. On failure, the visitor keeps what they typed and sees the phone number. A hidden trap field and Netlify's spam filter handle spam.

They work only on Netlify. A local server shows the error message. Keep field names stable, because renaming one splits its history in the Netlify dashboard.

**Email delivery is set in Netlify, not in this repository.** In the Netlify project, open the form notification settings and add an email notification for each form to `customer@jghvacapp.ca`. Submissions that Netlify marks as spam do not trigger an email, so check the spam list from time to time.

## Launch checklist

1. Add both email notifications, send a test through each form, and confirm that it reaches the inbox. Then set `formDeliveryVerified` to `true`.
2. Connect the Unavailable calendar, and confirm the notice period and any weekly days off.
3. Confirm the service area: `market`, `marketConfirmed`, `servicePostalPrefixes` (first three characters, such as `K9J`) and `serviceAreaConfirmed`. The postal code checker stays hidden until then.
4. Confirm any contractor registration to display: `showRegistration`, `registrationNumber`, `registrationUrl`.
5. With the owner's authorization, connect `jghvacapp.ca` in Netlify (see below).
6. Set `launchReady` to `true`, rebuild and commit. This removes `noindex`, and creates the sitemap. The build refuses to do this while a required setting is missing.
7. Submit the sitemap in Google Search Console and add the website to the Google listing.

### Domain

On 30 December 2026 the domain used Wix nameservers and pointed to Wix. Its email ran on Google Workspace: five `MX` records (`aspmx.l.google.com` and its alternates), an SPF `TXT` record (`v=spf1 include:_spf.google.com ~all`) and a `google-site-verification` `TXT` record.

Keep the nameservers where they are, and change only the website records (the root `A` records and the `www` `CNAME`) to the values Netlify gives. Netlify's documented values are an `A` record for the root domain to `75.2.60.5`, replacing the three Wix addresses (`185.230.63.107`, `.171`, `.186`), and a `CNAME` for `www` to `jg-hvac.netlify.app`. Add the domain in Netlify first and use the values shown there if they differ. Moving the nameservers to Netlify would stop email unless every mail record is copied first.

## Tests

- `npm test`: validation, swipe picker, and static checks of every page (links, contact details, structured data, `noindex`).
- `npm install`, `npx playwright install chromium`, then `npm run test:browser`: layouts, slideshows, forms and navigation in a real browser. Form posts are intercepted, so nothing is sent.

See `QA_REPORT.md` for the latest results. `_redirects` keeps project files such as this one from being served on the website.

## Version 2 brand and motion

See BRAND_AND_DESIGN.md for the original logo, palette, audit fixes, reference sites and motion decisions. Files in assets/brand/ are reusable brand assets. The local 3D video starts once when visible on standard-motion devices and can be paused or replayed with its 3D button. It has no audio. The carousel has separate controls. All content stays available without the optional visual effects.
