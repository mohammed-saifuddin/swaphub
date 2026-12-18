# Free Cloud Deployment Guide (Vercel + Render + Neon + Cloudinary)

Everything in this setup uses free tiers with no credit card required to start.

---

## 1. Create a Free PostgreSQL Database (Neon)
1. Go to https://neon.tech and create a free account & project.
2. Copy the **Connection String** (looks like `postgresql://neondb_owner:...@ep-....aws.neon.tech/neondb?sslmode=require`).
3. You do **not** need to run SQL manually—`olx-backend` automatically creates all tables (`users`, `listings`, `listing_media`, `favorites`, `messages`) and seeds demo listings on first startup.

---

## 2. Create a Free Image & Video Storage Account (Cloudinary)
1. Go to https://cloudinary.com and sign up for a free account.
2. From the Cloudinary Dashboard, copy:
   - **Cloud Name** (`CLOUDINARY_CLOUD_NAME`)
   - **API Key** (`CLOUDINARY_API_KEY`)
   - **API Secret** (`CLOUDINARY_API_SECRET`)

---

## 3. Push Code to GitHub
Push both `olx-backend` and `olx-marketplace` to GitHub (either as two repositories or two folders inside one monorepo).
Make sure `.env` and `node_modules` stay ignored (`.gitignore` is already configured in both folders).

---

## 4. Deploy Backend on Render (Free Web Service)
1. Go to https://render.com → **New +** → **Web Service**.
2. Connect your GitHub repo.
   - **Root Directory:** `olx-backend` (if using a monorepo)
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. Add **Environment Variables**:
   - `DATABASE_URL` = *(your Neon connection string)*
   - `JWT_SECRET` = *(any long random 32+ char string)*
   - `CLOUDINARY_CLOUD_NAME` = *(from Cloudinary)*
   - `CLOUDINARY_API_KEY` = *(from Cloudinary)*
   - `CLOUDINARY_API_SECRET` = *(from Cloudinary)*
   - `FRONTEND_URL` = `http://localhost:5173` *(update this to your Vercel URL after Step 5, e.g. `https://swaphub.vercel.app`)*
4. Deploy and copy your Render URL (e.g. `https://swaphub-olx-backend.onrender.com`).
   Verify `https://your-render-url.onrender.com/api/health` returns `{"ok":true,"service":"olx-backend","storage":"cloudinary"}`.

---

## 5. Deploy Frontend on Vercel (Free)
1. Go to https://vercel.com → **Add New...** → **Project**.
2. Import your GitHub repo.
   - **Root Directory:** `olx-marketplace` (if using a monorepo)
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-render-url.onrender.com` *(no trailing slash)*
4. Click **Deploy** and copy your Vercel URL (e.g. `https://swaphub-marketplace.vercel.app`).
5. Go back to **Render → Environment** and update `FRONTEND_URL` to your Vercel URL (`https://swaphub-marketplace.vercel.app`), then save/redeploy.

---

## Notes on Free Tier Behavior
- **Render Free** spins down after 15 minutes of inactivity; the first request after idle takes ~20–30 seconds to wake up.
- All database rows stay safely in **Neon**, and all uploaded images/videos stay permanently in **Cloudinary**.
- Cloudinary Free supports up to **10 MB per image** and **100 MB per video**.
