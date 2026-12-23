# Moving the shop to Hostinger (VPS + Coolify)

After this, everything runs on one server you pay for:

| What           | Where                                                                        |
| -------------- | ---------------------------------------------------------------------------- |
| Website        | Hostinger VPS, built from GitHub by Coolify (every push to `main` redeploys) |
| Database       | PostgreSQL on the same VPS, made in Coolify, backed up daily                 |
| Product photos | The VPS disk, in a permanent folder mounted at `/app/storage`                |

Neon (old database), Supabase (old photos) and Render (old hosting) are no longer used once this is done.

---

## 1. Buy (client's Hostinger account)

- **VPS → KVM 1**. Location: India if offered. Operating system: **Applications → Coolify**. Set a strong root password.
- **Domain** (1 year).
- Ask the client to share access with you from hPanel, so you use your own login.
- Turn on **two-factor login** for the Hostinger account.

## 2. Point the domain at the server

hPanel → Domains → your domain → DNS records. Remove old A records for `@` and `www`, then add:

| Type | Name  | Points to |
| ---- | ----- | --------- |
| A    | `@`   | VPS IP    |
| A    | `www` | VPS IP    |

You can do this now or at step 7. The old site keeps running on Render until the domain points here.

## 3. Open Coolify

Open `http://VPS-IP:8000`, create the Coolify admin account (strong password: this controls the whole server).
Then **Projects → + New** → name it `Sri Meenakshi`.

## 4. Create the database

In the project: **+ New → Database → PostgreSQL** (latest version) → **Start**.

- Copy its **Postgres URL (internal)**. It looks like `postgres://postgres:…@<name>:5432/postgres`. This is the app's `DATABASE_URL`.
- **Backups** tab → **Add scheduled backup** → every day (`0 2 * * *` = 2 am), keep at least 14.

## 5. Create the website

In the project: **+ New → Private Repository (with GitHub App)** → install the app on the `meenakshi-saree` repository only.

- Branch `main`, **Build Pack: Dockerfile**, **Port: 3000**.
- **Domains**: `https://yourdomain.com,https://www.yourdomain.com` (HTTPS certificates are automatic).
- **Persistent Storage** → **+ Add** → Volume, destination path **`/app/storage`**. Photos live here and survive every redeploy.
- **Environment Variables**:

| Name                                                                | Value                                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`                                                      | the internal Postgres URL from step 4                                        |
| `AUTH_SECRET`                                                       | same value as on Render (keeps customers signed in), or any long random text |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`                                     | the admin login (the real accounts are copied over in step 6)                |
| `NEXT_PUBLIC_SITE_URL`                                              | `https://yourdomain.com` — tick **Build variable**                           |
| `CLIENT_IP_HEADER`                                                  | `x-real-ip` (so login limits see the visitor's real address)                 |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | only when Razorpay is set up                                                 |

Do **not** add `SUPABASE_URL` or `SUPABASE_SECRET_KEY`: without them, photos are saved on the server's disk.

**Deploy.** The first build takes 5–10 minutes. When the logs show `[start] starting web server`, the site is up (still empty).

## 6. Copy the shop across (one command)

Coolify → the app → **Terminal** → run, with the Neon address from `.env.render` (`DATABASE_URL` there):

```sh
OLD_DATABASE_URL='postgresql://…neon.tech/…' node /migrate/move-to-server.mjs --yes
```

It copies every product, order, customer, page and setting from Neon, downloads every photo from Supabase onto the
server, and updates the photo links. It ends with `ALL DONE` when every row count matches and every photo is on the server.
The old database is only read, never changed.

Do this **just before** step 7: orders placed on Render after the copy would not be on the new site. Running it again
starts the copy over (it empties the new database first), so never run it after the new site has taken real orders.

## 7. Go live

1. Open `https://yourdomain.com` (domain from step 2 must point here): check the homepage, a product, the admin login,
   a test order, and uploading a photo in the admin.
2. Razorpay (when used): webhook URL `https://yourdomain.com/api/razorpay/webhook`.
3. Google Search Console: add the domain, submit `https://yourdomain.com/sitemap.xml`.
4. Update the website link on Instagram and Google Business.
5. Keep Render, Neon and Supabase for 1–2 weeks as a fallback, then delete them.

## 8. Lock the server down (do this on day one)

1. **Coolify on HTTPS, then close port 8000.** Add a DNS A record `coolify` → VPS IP. Coolify → **Settings** →
   Instance domain `https://coolify.yourdomain.com` → Save. Once that opens, stop using `http://VPS-IP:8000`.
2. **Firewall.** hPanel → VPS → **Security → Firewall** → new rule set: accept TCP **22** (SSH), **80**, **443**;
   drop everything else (this closes 8000, 6001, 6002 and the database). Check the site and the Coolify domain still open.
3. **Database stays private.** In Coolify, leave the database's **Make it publicly available** switched **off**. The
   app reaches it on the internal network.
4. **SSH.** hPanel → VPS → **SSH keys**: add your key. Then, from your computer, check that you can log in with the key
   before you think about turning off password login.
5. **Two-factor login** on Hostinger, GitHub and Coolify (Coolify → Profile → Two-factor).
6. **Change the admin password** after the move (admin → My account). Use a password that is not used anywhere else.
7. **After step 6**, the Neon address you typed is in the Coolify terminal's history. Delete the Neon project when you
   retire it, so that address stops working.
8. **Updates.** Coolify → Settings → keep auto-update on. Hostinger handles the base system; reboot from hPanel now and
   then when it asks.

## Backups

- **Database**: Coolify's daily backup (step 4).
- **Whole server (photos included)**: Hostinger hPanel → VPS → Backups / Snapshots. Take a snapshot before big changes.
- Keep a copy away from the server too (download a backup now and then). A backup that only lives on the server does not help if the server is lost.
