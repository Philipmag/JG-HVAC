# QA report: 30 December 2026

Business details, Netlify Forms delivery, project slideshow and Google review.

| Check | Result |
|---|---|
| Unit tests (validation and swipe picker) | 15 of 15 pass |
| Static check of 20 HTML files | Pass: links, assets, headings, labels, ARIA targets, image sizes, no em dashes |
| Contact details | Pass: the same phone, email, directions link and structured data on every page |
| Layout in Chromium | Pass: 19 pages at 320, 375, 768, 1024 and 1280 px, no sideways scrolling |
| Slideshows, 3D animation, swipe picker, filters, photo viewer, FAQ, postal check | Pass in Chromium |
| Forms | Pass with intercepted posts: validation, rejected and accepted submissions |
| Forms on the Netlify preview | Pass: Netlify accepted one labelled test through each form, and answers 404 to an unknown form |
| Project files on the Netlify preview | Pass: blocked with 404; `noindex` header present |
| Pages without JavaScript, and the not-found page | Pass |
| Launch build, in a temporary copy | Pass: blocked while settings are missing; otherwise removes `noindex` and writes a 19-page sitemap |

## Fixed during the audit

- The home and Service area pages scrolled sideways on phones 375 to 414 px wide, and the header overflowed on small laptops.
- The service request form sent nothing. It now posts to Netlify Forms.
- Project notes, tests and build scripts were publicly readable on the preview site.
- Visible text included internal notes such as "supplied service list" and "must be approved before launch".

## Not tested

- Arrival of form emails in the customer@jghvacapp.ca inbox. This needs the Netlify notification settings.
- Safari, Firefox and physical phones.
- A full WCAG audit or Lighthouse score.
