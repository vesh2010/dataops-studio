# Publishing DataOps Studio for Free With Cross-Device Cloud Accounts

Everything is already provisioned and wired in your codebase:
- **Cloudflare Pages Project (Created):** **`dataops-studio`** -> **`https://dataops-studio.pages.dev`** (account `5b4f2cd7f7da7b0aa4f05729dbb7a7d4`).
- **Live Supabase Cloud Backend:** Project **`dataops-studio`** (`enhkaiefyagtqkwdawaw`, region `ap-south-1`), table `public.user_progress` with strict Row-Level Security (`(select auth.uid()) = user_id`), Edge Function `delete-account` for GDPR self-service deletion, and public client credentials wired cleanly into `src/ui/cloud-config.js`.
- **Offline single-file Desktop build:** `npm run build` -> `index.html` (pre-configured for cloud sign-in when online, 100% functional offline locally)
- **Fast CDN-cached Web build:** `npm run build:web` -> `dist-web/` (splits large SQLite WASM & Brython stdlib bundles into cacheable `assets/` + includes Cloudflare `_headers`)
- **Cloud Auth & Cross-Device Sync UI:** Built into the topbar **Cloud Sync** button (`Sign In`, `Create Account`, `Magic Link`, `Google / GitHub OAuth`, automatic union + max-score conflict-free merge, and self-service **Delete Cloud Account**).

---

## Step 1: Publish `dist-web/` to `dataops-studio.pages.dev`
### Quickest Way (Wrangler CLI — 1-Time Browser Login)
```powershell
npx wrangler login
npm run deploy
```

### Drag-and-Drop Way (No CLI Login Needed)
1. Open **`dash.cloudflare.com -> Workers & Pages -> dataops-studio -> Create deployment`**.
2. Drag and drop the **`dist-web/`** folder (not the whole project folder).
3. Your site goes live immediately at **`https://dataops-studio.pages.dev`**.

### Automated CI Way (GitHub Push -> Cloudflare Pages / GitHub Pages + Keep-Alive)
1. Push this project to a GitHub repository.
2. Under GitHub **Settings -> Secrets and variables -> Actions**:
   - **Secrets (for Cloudflare Pages):** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
   - *(Or omit Cloudflare secrets and set **Settings -> Pages -> Source: GitHub Actions** to deploy free to GitHub Pages automatically.)*
3. `.github/workflows/deploy-and-keepalive.yml` validates, builds `dist-web/`, deploys, and pings Supabase twice a week so the free-tier database stays active.

---

## Step 2: Configure Redirect URLs (and Optional Google/GitHub Login) in Supabase
1. Open your Supabase Dashboard (`enhkaiefyagtqkwdawaw`) -> **Authentication -> URL Configuration**:
   - Set **Site URL** to **`https://dataops-studio.pages.dev`**.
   - Add both **`https://dataops-studio.pages.dev/**`** and **`http://localhost:*/**`** under **Redirect URLs** (so Magic Links and Email Confirmations redirect back to your live site instead of `localhost:3000`).
2. Optional social login: under **Authentication -> Providers**, enable **Google** and/or **GitHub** and paste your OAuth Client ID & Secret.
3. Optional custom SMTP / email settings: under **Authentication -> Providers -> Email**, choose whether new Email + Password accounts require email confirmation before first sign-in.

---

## Cloning / Self-Hosting on a Different Supabase Project
If you ever want to spin up a separate backend:
1. Run `supabase/schema.sql` in the new project's **SQL Editor**, and deploy `supabase/functions/delete-account/index.ts`.
2. Override URL + Publishable Key via `src/ui/cloud-config.js` or build environment variables (`DATAOPS_SUPABASE_URL`, `DATAOPS_SUPABASE_ANON_KEY`) before running `npm run build:web`.
