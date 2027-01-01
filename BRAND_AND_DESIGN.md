# J&G identity and design notes
27 December 2026

## Design direction

- Product: residential furnace, cooling, heat pump, water heater, thermostat and household appliance service.
- Character: practical, precise, welcoming.
- World: powder-coated equipment, workshop blue, yellow service markings and the materials of an HVAC installation.
- Moments: a locally rendered 3D equipment scene and a swipeable service chooser.
- Signature: the angled yellow roof stroke appears as a small directional cut in the photo reveals and selected controls.

## Redline audit and fixes

| Issue in the previous design | Adjustment |
|---|---|
| Generic hero slogan and thick accent-coloured display lettering | Specific service headline, quieter type and one yellow phrase |
| Repeated uppercase labels and decorative trust text | Remove labels that repeat headings; retain service categories and process information |
| Teal overlays, decorative circles and colour-shaded effects | Solid cobalt, navy and yellow; neutral backgrounds; no decorative glows or blobs |
| Template fan icon | J&G company logo |
| Repeated vague service descriptions | Concrete equipment and repair or installation scope; concise quotations and appointment language |
| Catalogue only | Optional swipe service chooser with skip, choose, undo and reset; browsing remains available |
| Photo carousel lacked a distinctive first frame | Original Blender-rendered condenser and wall unit, with silent motion and static fallback |
| Broad fade-up effects | Brief manga-panel-inspired diagonal image cut in yellow and staggered entry, only once per panel |
| Em dash punctuation | Rewritten or removed throughout HTML, source, text and documentation |

## Palette

| Role | Value |
|---|---|
| Deep blue | #102B63 |
| Cobalt | #123779 |
| Golden yellow | #FFD043 |
| Light blue surface | #EAF0FA |
| Page background | #F4F6FA |
| Ink | #172B4D |
| Body text | #4C5D76 |
| White | #FFFFFF |

Blue signals the technical, cooling side of the company; yellow signals warmth and becomes the prominent action colour against dark surfaces. Dark text on yellow, and white text on cobalt, are used for readable contrast. Semantic error and success colours remain reserved for validation feedback.

## Logo

Supplied by the business on 1 January 2027. It replaces the earlier blue and yellow monogram.

| Design | Use | Status |
|---|---|---|
| First design: emblem, divider and name | Website navigation and mobile header | In use |
| Final design: appliance illustrations and slogan | Official logo, About page, marketing, business cards, vehicles | File not received yet. The About page shows the first design with the slogan as text |

Meaning: the house stands for residential comfort, the flame for heating and furnace services, the snowflake for cooling and air conditioning, the appliances for appliance installation and repair, and the red and blue curves for heating, cooling and airflow.

Slogan: "Keep Your Home Comfortable All Year Round" (`slogan` in `site-settings.json`).

Files in `assets/brand/`:
- `logo-horizontal.png`: full-size first design, transparent background
- `logo-horizontal.webp`: website copy
- `icon-512.png`, `apple-touch-icon.png`: emblem on white
- `favicon.png`: the flame alone, because the full emblem is unreadable in a browser tab
- `social-card.png`: preview image for shared links

Use the logo on white or a very light background. Its navy lettering disappears on dark blue. Do not recolour it. These are pixel images, so get a vector file (SVG, AI, EPS or PDF) before printing large signs or vehicle graphics.

## Design references

The prior approval included an audit of ten traffic-estimated HVAC and appliance sites plus Reliance as a Canadian strategic comparator. The design pass also used high-traffic product storytelling and equipment references. The figures below are Semrush domain-wide estimated visits for November 2026, not verified unique users, revenue or conversion rates. Visual decisions are designer judgments, not evidence that a particular feature caused the traffic.

| Reference | Est. monthly visits | What J&G adapts |
|---|---:|---|
| [Apple AirPods Pro](https://www.apple.com/airpods-pro/) | 1.01B across apple.com | Large physical product imagery, short focused copy, purposeful motion and a clear next action |
| [Dyson Hot+Cool](https://www.dyson.com/air-treatment/air-purifier-heaters/purifier-hot-cool-hp2) | 9.54M across dyson.com | Equipment-centred storytelling and restrained airflow demonstrations |
| [Mr. Appliance](https://www.mrappliance.com/) | 1.76M, prior audit | Appliance-level service navigation, quote after assessment, clear scheduling path |
| [Sears Home Services](https://www.searshomeservices.com/) | 949,680, prior audit | Distinguish appliance and HVAC repair journeys |
| [Service Experts](https://www.serviceexperts.com/) | 821,490, prior audit | A prominent location and service path |
| [ARS](https://www.ars.com/) | 527,250, prior audit | Granular service pages and quote FAQs |
| [Enercare](https://www.enercare.ca/ontario/support/heating-cooling) | 409,410 | Service-specific appointment paths, Canadian coverage clarity |
| [One Hour Heating & Air Conditioning](https://www.onehourheatandair.com/) | 402,540, prior audit | Immediate service action |
| [Aire Serv](https://www.aireserv.com/) | 328,660, prior audit | Location, dedicated HVAC service pages and expectations |
| [Carrier Canada](https://www.carrier.com/residential/en/ca/products/heating-cooling/) | Not freshly verified for this pass | Organize equipment by customer needs |
| [Lennox product selector](https://www.lennox.com/residential/products/) | Not freshly verified for this pass | Help customers choose equipment without hiding the regular catalogue |

Sources: [Apple traffic](https://www.semrush.com/website/apple.com/overview/?source=trending-websites), [Dyson traffic](https://www.semrush.com/website/dyson.com/overview/), [Mr. Appliance traffic](https://www.semrush.com/website/mrappliance.com/overview/?source=trending-websites), [Enercare traffic](https://www.semrush.com/website/enercare.ca/overview/). Earlier service benchmarks are from the approved J&G audit dated 26 December 2026. The visual style is original, and no competitor branding, proprietary interfaces, photos or text are copied.

## Local 3D asset

The user declined Higgsfield's 35-credit quote and approved local 3D instead. No Higgsfield generation was submitted. The equipment film is a newly constructed Blender scene using original geometry, materials and lights, rather than AI-generated video. It shows a generic condenser, fan grille, rotating propeller, indoor wall unit and three illustrative yellow airflow lines. It is a conceptual visual, not an accurate model of a specific brand or product.

The local clip is three seconds, silent, H.264, 640 x 480, with a separate 720 x 540 WebP poster and a 540 x 405 small variant. The site does not contact Higgsfield or load a remote video. Play and pause work independently of the hero slide controls; reduced motion disables autoplay. The user can explicitly play the clip. Render source: tools/brand/render_equipment.py. For a fresh render, use Blender and FFmpeg as documented in the source.

## Interaction

Swipe right or Choose selects the current service, reveals a direct link to the request form and advances. Swipe left or Skip advances without deleting a service. Undo restores the previous decision. The picker never submits the form or stores a selection externally. On keyboard, focus the card stack and press Left/Right. Customers may skip the picker entirely and use the service catalogue. Reduced motion avoids the card flight and diagonal cut.

The cleanup was informed by the unslop skill by Damir Sokolovsky (@heydamir), CC BY 4.0. No template or visual example was copied.
