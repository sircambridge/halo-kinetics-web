# Halo Kinetics web

Marketing site for HALO, built with Jekyll for GitHub Pages. This is a mockup: the Buy now buttons are placeholders.

## Run it

```
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000/halo-kinetics-web/

## Change it

| What | Where |
|---|---|
| Page text | `index.html` |
| Demo clips, prototypes, AI requests, products | `_data/*.yml` |
| Links (TestFlight, social, checkout) | `_config.yml` |
| Look | `assets/css/site.css` |
| Spinning ring, video playback | `assets/js/site.js` |

To open the shop, set `buy_url` in `_config.yml` and the prices in `_data/products.yml`.

## Publish

Push to GitHub, then Settings > Pages > Deploy from a branch > `main`, `/ (root)`. For a custom domain, set `url` to the
domain and `baseurl` to `""`, and add a `CNAME` file.
