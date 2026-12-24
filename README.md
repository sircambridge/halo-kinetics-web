# Halo Kinetics web

Marketing site for HALO, built with Jekyll for GitHub Pages. The shop is not open: the main buttons lead to a waitlist form.

## Run it

```
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000/

## Change it

| What | Where |
|---|---|
| Page text | `index.html` |
| Demo clips, prototypes, AI requests, products | `_data/*.yml` |
| Links (TestFlight, social, checkout) | `_config.yml` |
| Look | `assets/css/site.css` |
| Spinning ring, video playback | `assets/js/site.js` |

Google Analytics is set by `analytics_id` in `_config.yml` and only runs on the published site. If you change what it collects, update `privacy.html`.

The waitlist form posts to Buttondown (`waitlist_url` in `_config.yml`). The contact address on the privacy page is set at the top of `privacy.html`.

To open the shop, set `buy_url` in `_config.yml` and the prices in `_data/products.yml`.

## Publish

Push to GitHub, then Settings > Pages > Deploy from a branch > `main`, `/ (root)`. For a custom domain, set `url` to the
domain and `baseurl` to `""`, and add a `CNAME` file.
