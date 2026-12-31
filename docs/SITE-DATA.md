# Site data (`site-data.json`)

All editable contact details, social links, navigation labels, and CTA text live in a single JSON file at the **repository root**: [`site-data.json`](../site-data.json).

The site loads this file in the browser (`fetch` in `js/main.js`) and updates links and labels at runtime. No build step is required; Vercel serves the JSON as a static asset.

## Schema

| Section | Purpose |
| -------- | -------- |
| `site` | Brand name (`name`, `nameDisplay`), document `title`, `copyrightName` in the footer line. |
| `meta` | Default `description` and Open Graph `ogDescription` (applied to `<meta>` tags via JS). |
| `contact.phone` | `display` (human-readable) and `e164` (country code + number, no `+`, used for WhatsApp). |
| `contact.email` | Footer mailto address. |
| `contact.whatsapp` | `baseUrl` (usually `https://wa.me`) and `quoteMessage` (prefilled text on quote CTAs). |
| `social.whatsapp` | Top-bar icon `ariaLabel`. |
| `social.instagram` | Profile `url`, footer `handle`, and `ariaLabel`. |
| `nav.header` / `nav.footer` | Arrays of `{ "label", "href" }` for main and footer navigation. |
| `ctas.hero` / `ctas.orcamentos` | Button `label` only; WhatsApp URLs are built from `contact.phone.e164` and `contact.whatsapp.quoteMessage`. |
| `footer.whatsappLabel` | Visible text for the footer WhatsApp line (include the display phone if you want it shown). |
| `hero` | `titleLines` (array of strings, joined with `<br />` in the H1) or `title`; `lead` (hero paragraph). |
| `sobre` | `pill`, `title`, `paragraphs` (array of HTML strings, each wrapped in `<p>`; may include `<strong>`). |
| `acervo` | `pill`, `title`, `lead`; `products` array of `{ "title" }` for product cards (`data-site-ref="product-card-0"` …). |
| `orcamentos` | `title` and `text` for the quote section heading and body copy. |

## WhatsApp URLs

- **Icon / footer contact (no prefill):** `{baseUrl}/{e164}` → e.g. `https://wa.me/5571997036019`
- **Hero and Orçamentos buttons:** same URL with `?text=` + URL-encoded `quoteMessage`

After you change `e164` or `quoteMessage`, update `footer.whatsappLabel` and `contact.phone.display` if those strings should stay in sync.

## How to edit

1. Open `site-data.json` in the repo (or edit on GitHub).
2. Change values; keep valid JSON (double quotes, commas).
3. Deploy or push to `main`; refresh the site. Hard-refresh if the browser cached an old JSON file.

## HTML hooks

Elements that receive data are marked with `data-site-ref="…"` in `index.html`. The mapping is defined in `js/main.js` (`applySiteData`). Do not remove those attributes when editing copy in JSON.

If `site-data.json` fails to load, the page keeps the placeholder values baked into the HTML.