# Taking the G-Cube Infotech website live

This guide takes about 30–45 minutes, done once. You need a Google account. Nothing here needs
programming knowledge — just copy and paste.

> **Cost:** Hosting is free and allows commercial use. **Cloud Storage** (product photos) is only
> available on Firebase's pay-as-you-go **Blaze** plan. Blaze still includes a free allowance
> (5 GB of photos, plus 50,000 database reads per day), which comfortably covers a catalogue of
> 100+ laptops (about 200 MB of photos). A business at this size should expect ₹0 a month.
>
> **About the $300 free-trial credit:** it lasts **90 days**. When it ends, open Google Cloud
> Console → **Billing** and **activate your full account**, otherwise Firestore and Storage stop
> working and the site's catalogue goes down. After activation you still pay ₹0 while usage stays
> within the free allowance. Set a reminder for about 80 days after you upgrade.

---

## 1. Create the Firebase project

1. Go to <https://console.firebase.google.com> → **Create a project**, for example `gcube-infotech`.
   The project ID becomes the free web address: `https://<project-id>.web.app`.
2. When asked about **Google Analytics**, turn it **on**. This gives you visitor counts, traffic
   sources and mobile/desktop numbers.
3. In the left menu, click the **Spark** plan badge, then **Upgrade → Blaze**, and add a billing account.
   Accept the free-trial credit if offered. Then set a **budget alert**, for example ₹200/month,
   under Google Cloud Console → Billing → Budgets & alerts.

## 2. Register the website

1. On the project home page, click **</> (Web)**, enter the name `G-Cube website` and tick
   **Also set up Firebase Hosting**. Then click **Register app**.
2. Firebase shows a `firebaseConfig` block. Keep it: you need its values in step 6.
   These values are **not secret**; they're meant to be public.

## 3. Turn on the services

| Service | Where | Settings |
|---|---|---|
| **Authentication** | Build → Authentication → Get started | Enable **Email/Password** only |
| **Firestore** | Build → Firestore Database → Create database | Location **asia-south1 (Mumbai)**, **production mode** |
| **Storage** | Build → Storage → Get started | Location **us-central1** (only US regions get the free 5 GB), **production mode** |

The database stays in Mumbai for speed. Photos sit in the US free-tier region; browsers cache them, so repeat visits are instant.
Production mode starts with everything locked. The project's own security rules are applied in step 6.

## 4. Create the administrator account

1. **Authentication → Users → Add user**: enter the admin's email and a strong password.
2. Copy the new user's **User UID**, a long code.
3. **Firestore → Start collection**: collection ID `admins`. Set the document ID to **the UID you copied**,
   and add one field `email` (string) = the admin email. Save.

Only accounts listed in `admins` can use the admin panel. Nobody can add themselves to the list
from the website.

*Optional hardening:* go to **Authentication → Settings → User actions**, untick **Enable create
(sign-up)**, then click **Save**. Visitors could never get admin access anyway, but this also stops
stray accounts from being created.

## 5. Put the code on GitHub

The code should live in a GitHub repository (Claude can set this up). Every change pushed to the
`main` branch then deploys automatically.

## 6. Connect GitHub to Firebase (automatic deploys)

The project's Firebase config and WhatsApp number are already in the code (`.env.production`).
GitHub needs just **one** secret: a deploy key.

**a. Create the deploy key**
1. Open <https://console.cloud.google.com/iam-admin/serviceaccounts?project=gcube-infotech>
2. **+ Create service account**, name `github-deploy` → **Create and continue**.
3. Add these roles, one at a time: **Firebase Admin**, **Service Account User**,
   **Service Usage Consumer**. Then click **Done**.
4. Click the new `github-deploy` account → **Keys** tab → **Add key → Create new key → JSON**.
   A `.json` file downloads. Treat it like a password and never paste it into a chat or AI assistant.

**b. Add it to GitHub**
Repository → **Settings → Secrets and variables → Actions → New repository secret**
- Name: `FIREBASE_SERVICE_ACCOUNT`
- Value: open the `.json` file in Notepad/TextEdit, copy **everything**, and paste it here.

Save, then delete the `.json` file from your computer.

**c. Deploy.** Repository → **Actions → Deploy to Firebase → Run workflow**. It takes about
3 minutes. The site is then live at **https://gcube-infotech.web.app**.

### Alternative: deploy from your own computer
If you have Node.js 22 installed:
```bash
npm ci
cp .env.example .env.local      # then fill in the values
npx firebase login
npm run build
npx firebase deploy --only hosting,firestore,storage --project <project-id>
```

## 7. First steps after launch

1. Open `https://<project-id>.web.app/admin` and sign in.
2. Go to **Settings**: confirm the WhatsApp number and click **Test link**. Optionally add an email
   address and business hours.
3. **Add product** → fill in the form → upload photos → **Publish**.
4. Visit the public site and try **Enquire on WhatsApp** from your own phone.

### Updating an existing site
Each update can include new security rules (for example, the 15-featured limit). The automatic
GitHub deploy publishes them together with the website. If you deploy from your own computer, run
`npm run deploy:rules` as well. After an update, open **Inventory** once as the admin.

### If photo uploads fail with a permission error
The photo rules check the `admins` list in Firestore. Open Firebase console → **Storage → Rules**.
If a banner asks to let Storage read Firestore, click **Grant**.

## 8. Launch checklist (from the requirements document)

- [ ] Site loads at the deployed URL on phone and desktop
- [ ] Home, About and Contact pages read correctly
- [ ] Catalogue shows products from Firebase, and search and filters work
- [ ] Product details open in an overlay; closing it keeps your place and filters
- [ ] WhatsApp messages contain the right product details and go to the business number
- [ ] No prices visible anywhere on the public site
- [ ] Sold products show a SOLD label
- [ ] Admin can sign in, add, edit, publish, mark sold and remove products, and manage images
- [ ] Dashboard numbers change after you browse the site from another device

## Later: custom domain

Firebase Hosting → **Add custom domain** (e.g. `gcubeinfotech.in`) → add the DNS records it shows
at your domain registrar. HTTPS is set up automatically. Then update the `SITE_URL` variable and
re-run the deploy.
