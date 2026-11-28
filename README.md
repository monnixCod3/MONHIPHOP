<div align="center">

<img src="public/logo.png" alt="MONSTATE" width="130" />

# MONSTATE

**Independent Mon hip-hop streaming + music distribution — live at [monhiphop.de5.net](https://monhiphop.de5.net)**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20·%20Auth%20·%20Storage-3FCF8E?logo=supabase&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-222?logo=github&logoColor=white)
![License](https://img.shields.io/badge/license-Proprietary-red)

[Overview](#overview) · [Features](#features) · [Quick start](#quick-start) · [Supabase](#1-database-supabase) · [Deploy](#2-deploy-with-github-pages) · [Admin panel](#admin-panel) · [SEO](#seo) · [Privacy](#privacy-and-ip-logging) · [ภาษาไทย](#ภาษาไทย)

</div>

---

## Overview

One React app, one catalogue, one persistent player.

| Area | Route | Who |
|---|---|---|
| **MONSTATE MUSIC** | `/#/` | Listeners: home, browse, artist and release pages, library |
| **MONSTATE Distribution** | `/#/distribution` | Artists: account, 5-step release wizard, royalties |
| **Admin panel** | `/#/admin` | Label admin: visitors by IP, release review, artists, payouts, **file & folder manager** |

```mermaid
flowchart LR
  A[Artist uploads] --> B[Submit]
  B --> C[Visible on MONSTATE MUSIC]
  C --> D{Admin review}
  D -- Approve --> E[Live · ready for store delivery]
  D -- Send back --> F[Hidden until fixed]
  F --> A
```

## Features

- **Streaming:** persistent player, queue, seek, volume, lock-screen controls, likes, follows, search.
- **Distribution:** cover / audio upload, splits that must total 100%, ISRC, store selection, automatic delivery checks.
- **Visitor analytics:** every page view is logged with the visitor's **IP address**, page, referrer and device.
- **Admin dashboard:** views today, unique IPs, who is online now, 14-day chart, top pages and top IPs.
- **File & folder manager:** browse, upload files or whole folders (drag & drop), create folders, rename, move, multi-select delete, search, sort, preview images / audio / video / PDF, copy public link, download.
- **SEO:** `sitemap.xml`, `robots.txt`, canonical URL, Open Graph / Twitter cards, JSON-LD.
- **Security:** Row-Level Security on every table, admin-only RPCs, no secrets in the repository.
- **Demo mode:** runs without a backend (data in `localStorage`) for local design work.

## Quick start

```bash
git clone https://github.com/monnixcode/MONHIPHOP.git
cd MONHIPHOP
npm install
cp .env.example .env     # add your Supabase URL + anon key (optional: demo mode works without)
npm run dev              # http://localhost:5173
```

| Command | Description |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the build |

## 1. Database (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of [`supabase/schema.sql`](supabase/schema.sql), click **Run**. It is idempotent: re-running is safe.
3. **Authentication → URL Configuration:** Site URL `https://monhiphop.de5.net`, add the same URL (and `http://localhost:5173`) to *Redirect URLs*.
4. **Authentication → Providers → Email:** keep **Confirm email** ON.
5. Sign up once on the site (Distribution → Sign in), confirm the email, then run the last statement of `schema.sql` again to make `monnixcode@gmail.com` an admin:

```sql
insert into admins (user_id)
select id from auth.users where email = 'monnixcode@gmail.com'
on conflict do nothing;
```

6. **Project Settings → API:** copy the **Project URL** and the **anon public** key.

What the schema creates:

| Object | Purpose |
|---|---|
| `artists`, `releases`, `payouts`, `admins` | Catalogue, royalties, admin list |
| `visits` + `log_visit()` | Visitor log; the function reads the real client IP from the request headers |
| `admin_visit_stats()`, `admin_ip_summary()`, `admin_visits()`, `admin_purge_visits()` | Admin-only analytics |
| `admin_set_status()`, `admin_set_artist()`, `admin_set_payout()` | Admin-only moderation |
| Buckets `covers`, `audio`, `files` | Storage; admins can manage all three |

## 2. Deploy with GitHub Pages

The repository root *is* the project: no sub-folder, no build step to run by hand. A push to `main` builds and publishes via [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

1. Push the project to the **root** of your repository.
2. **Settings → Secrets and variables → Actions → New repository secret**

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | anon public key |

   The anon key is public by design (it ships in every Supabase web app). Never use the `service_role` key here.
3. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
4. **Settings → Pages → Custom domain:** `monhiphop.de5.net`, then tick **Enforce HTTPS** once the certificate is issued. (`public/CNAME` already contains the domain.)
5. **DNS** for `de5.net` (at your domain panel):

   | Type | Name | Value |
   |---|---|---|
   | `CNAME` | `monhiphop` | `monnixcode.github.io` |

6. Push to `main`, or run the workflow from the **Actions** tab. Done.

> Routing uses `#/…` URLs, so it works on GitHub Pages without server rewrites. `public/404.html` redirects direct links such as `/admin` to `/#/admin`.

## Admin panel

Open **`https://monhiphop.de5.net/#/admin`** and sign in with the admin account.

| Tab | What it does |
|---|---|
| **Overview** | Views and unique IPs today, online now, 14-day chart, top pages, top IPs, queue sizes |
| **Visitors** | *By IP address* (hits, pages, first / last seen, last page, device) and *Full log*; search, live refresh, CSV export, purge old records |
| **Releases** | Approve, send back with a reason, play tracks, export a delivery ZIP |
| **Artists** | Verify artists, set KYC status, handle payout requests |
| **Files** | Full file and folder manager for Supabase Storage (below) |

### File & folder manager

| Action | How |
|---|---|
| Switch bucket | `Site files` (admin assets), `Covers`, `Audio` |
| Upload | **Upload files**, **Upload folder**, or drag & drop files and whole folders |
| Create folder | **New folder** (stored as a hidden placeholder file) |
| Rename / move | Row buttons; folders are moved object by object; bulk **Move** for a selection |
| Delete | Row button or multi-select; folders are deleted recursively after confirmation |
| Share | **Copy public link**, **Download**, **Open** in the preview dialog |

File names are made URL-safe (`letters digits . _ - ( )`), so Thai or special characters in a name become `-`.

## SEO

- [`public/sitemap.xml`](public/sitemap.xml) and [`public/robots.txt`](public/robots.txt) are served from the site root and reference `https://monhiphop.de5.net`.
- Submit the sitemap in **Google Search Console** (Domain property `monhiphop.de5.net` → *Sitemaps* → `sitemap.xml`) and Bing Webmaster Tools.
- `index.html` carries the title, description, canonical, Open Graph, Twitter card and JSON-LD.
- Honest limit: pages use hash routes (`/#/artist/…`) and render client-side, so search engines index the home page well but individual artist or release pages poorly. For per-page indexing, move to path routing with pre-rendering.

## Privacy and IP logging

IP addresses are personal data (GDPR and similar laws). Before going public:

- Add a short privacy notice that says you record IP address, page and device to measure traffic.
- Use **Visitors → Purge old** regularly (for example, keep 90 days).
- The admin's own browsing under `/admin` is never logged.

How the IP is captured: the browser calls Supabase directly, and `log_visit()` reads `cf-connecting-ip` / `x-forwarded-for` from the request headers on the database side. No tracking script, cookie or third party is involved. A session id lives in `sessionStorage` only.

## Project structure

```
.
├─ index.html                 SEO metadata, JSON-LD
├─ public/                    CNAME, robots.txt, sitemap.xml, 404.html, icons
├─ supabase/schema.sql        Tables, RLS, RPCs, storage (run once)
├─ .github/workflows/         pages.yml (deploy) · ci.yml (build check)
└─ src/
   ├─ music/                  Listener site
   ├─ dist/                   Distribution: landing, dashboard, release wizard
   ├─ admin/                  Admin shell, Visitors, FileManager
   ├─ auth/AuthForm.jsx       Shared sign-in / sign-up
   ├─ lib/                    store, cloud (Supabase), analytics, admin, storageApi
   └─ styles/                 base · music · dist · admin
```

## Security notes

- Every table has Row-Level Security; admin actions go through `security definer` functions that call `is_admin()`.
- Keep **Confirm email** enabled so nobody can claim the admin email address.
- Only the anon key is used in the browser. Keep the `service_role` key out of the repository and out of GitHub secrets for this site.
- Commercial terms in `src/config.js` (`TERMS`) are placeholders; replace them with your contract.

## Troubleshooting

| Problem | Fix |
|---|---|
| Admin tabs say "Supabase needed" | Secrets missing at build time; add them and re-run the workflow |
| `permission denied` / `not admin` | Run the final `insert into admins …` statement after signing up |
| Visitors tab empty | Open the public site once in another tab; check `schema.sql` ran without errors |
| IP shows `unknown` | The request had no forwarding headers (rare); hosted Supabase sets them |
| Upload fails with "already exists" | Same name in that folder; rename or delete the old file |
| HTTPS certificate pending | DNS `CNAME` must resolve to `monnixcode.github.io`; wait a few minutes |

---

## ภาษาไทย

**MONSTATE** คือเว็บสตรีมมิ่งและระบบจัดจำหน่ายเพลงอิสระ โดเมน [monhiphop.de5.net](https://monhiphop.de5.net)

**ขั้นตอนใช้งานแบบย่อ**

1. สร้างโปรเจกต์ที่ supabase.com แล้วรัน `supabase/schema.sql` ทั้งไฟล์ใน SQL Editor
2. สมัครสมาชิกในเว็บ 1 ครั้ง ยืนยันอีเมล แล้วรันคำสั่ง `insert into admins …` ท้ายไฟล์อีกรอบ เพื่อเป็นแอดมิน
3. อัปโหลดโปรเจกต์ไว้ที่ **root** ของ GitHub repo (ไม่ใส่ในโฟลเดอร์ย่อย)
4. ตั้ง Secrets: `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY`
5. Settings → Pages → Source เลือก **GitHub Actions** และใส่ Custom domain `monhiphop.de5.net`
6. ตั้ง DNS: `CNAME` ชื่อ `monhiphop` ชี้ไป `monnixcode.github.io`
7. เข้าแอดมินที่ `https://monhiphop.de5.net/#/admin` ดูผู้เข้าชมเป็น IP address และจัดการไฟล์/โฟลเดอร์ได้ในแท็บ **Files**

**หมายเหตุ:** IP address ถือเป็นข้อมูลส่วนบุคคล ควรแจ้งผู้เข้าชมในนโยบายความเป็นส่วนตัว และลบข้อมูลเก่าเป็นระยะด้วยปุ่ม **Purge old**
