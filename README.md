# TGRank — Telegram Channels Directory

**Live site: [https://tgrank.xyz](https://tgrank.xyz)**

TGRank is a searchable directory and ranking of public Telegram channels. Browse channels by category, see member counts and growth, read recent posts, and discover trending channels — all server-rendered for fast loads and SEO.

## Architecture

- **Cloudflare Workers** — a single Worker (`index.js`) handles routing and server-side rendering (SSR) of every page: home, categories, channel pages, posts, reports, guides and sitemaps.
- **Cloudflare D1** — SQLite database storing indexed channels, posts, member-count history and crawl state.
- **Telegram ingestion** — channels are crawled and refreshed automatically; new posts and member counts are synced into D1.
- **SEO** — SSR HTML with canonical URLs, Open Graph tags, JSON-LD structured data, slim XML sitemaps and an HTML sitemap for crawlability.

## Features

- Channel rankings by members, with daily/weekly growth and trending reports
- Category browsing (crypto & trading, tech & AI, news, entertainment, gaming, education and more)
- Channel detail pages with recent posts, similar channels and growth history
- Search across indexed channels
- SEO guides and data reports (e.g. trending channels report)
- Bot integration for channel submission and forwarding

## Links

- Website: https://tgrank.xyz
- Crypto & Trading channels: https://tgrank.xyz/category/crypto-trading
- Trending report: https://tgrank.xyz/reports/trending
