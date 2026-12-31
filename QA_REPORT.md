# QA report: 30 December 2026

Visit calendar, slideshow repair and professionalism audit.

| Check | Result |
|---|---|
| Unit tests (forms, dates, availability calendar, swipe picker) | 23 of 23 pass |
| Static check of 20 HTML files | Pass |
| Layout in Chromium | Pass: 19 pages at 320, 375, 768, 1024 and 1280 px |
| Project slideshow | Pass: changes by itself with and without reduced motion, keeps going after a click, and pauses |
| Calendar | Pass: unavailable days, single day, range across a closed day, keyboard, 375 px |
| Forms | Pass with intercepted posts |
| Accessibility scan (axe-core, WCAG 2.2 A and AA rules) | No violations on the 11 pages scanned at 1280 and 390 px. One best-practice note: heading order on the not-found page |

## Fixed

- The slideshows were frozen, with Play disabled, for visitors whose device has reduced motion on. They also stopped for good after a click on an arrow.
- The postal code checker accepted any valid code without checking coverage. It is hidden until coverage is confirmed.
- The same generated picture of a man at an oven stood for ovens, microwaves and dryers.
- A stock living room and a stock technician headed the About and Services pages. Both now show J&G work.
- Vague symptoms such as "Inconsistent performance" are now specific.
- Card icons were off-centre, a photo did not fill its frame, some text was under 10 px, and breadcrumb contrast was too low.
- Gallery cards showed each title twice.

## Not tested

- The calendar feed with a real Google Calendar.
- Arrival of form emails in the inbox.
- Safari, Firefox, physical phones and screen readers.
