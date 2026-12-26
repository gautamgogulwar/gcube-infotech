# Run the G-Cube Infotech website on your computer

This takes about 15 minutes the first time. Works on Windows and Mac.

The local website connects to your **real** Firebase project (`gcube-infotech`). Laptops you add in
the admin panel are saved for real and will also appear on the live site once it launches. That's
fine: you'll be preparing your catalogue early.

> **Already ran the first version?** Unzip the new version into a fresh folder, then run
> `npm install`, `npx firebase login` (if asked) and **`npm run deploy:rules`**. Version 2 adds new
> admin-only data (activity history and display order), so the security rules in your Firebase project
> must be updated, or saving products will fail with a permission error. Then run `npm run dev` as usual.
> Your existing laptops, images and settings are kept.

---

## 1. Install Node.js (one time)

1. Go to <https://nodejs.org> and download the **LTS** version (22 or newer).
2. Run the installer and accept the defaults.
3. Open a terminal:
   - **Windows:** Start menu → type **PowerShell** → open it.
   - **Mac:** Spotlight (⌘ Space) → type **Terminal** → open it.
4. Check it worked (it should print `v22.x` or higher):
   ```bash
   node -v
   ```

## 2. Unzip the project

Unzip `gcube-infotech-website.zip` somewhere easy to find, e.g. your **Documents** folder.
You'll get a folder called `gcube-infotech`.

In the terminal, go into that folder.

**Windows:**
```bash
cd $HOME\Documents\gcube-infotech
```

**Mac:**
```bash
cd ~/Documents/gcube-infotech
```

> Tip: you can type `cd ` (with a space) and then drag the folder into the terminal window.

## 3. Install the project's packages (one time)

```bash
npm install
```

This takes 2–5 minutes. Warnings are normal; only **errors** matter.

> **Windows only:** if you get *"running scripts is disabled on this system"*, run this once, then repeat the command:
> ```bash
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

## 4. Upload the security rules to Firebase (one time)

Your Firebase database is currently fully locked, so even the website can't read it. This step
uploads the website's tested rules. They let visitors see published laptops, and only your admin
account can change anything. **It does not publish the website.**

```bash
npx firebase login
```
A browser window opens. Sign in with the Google account that owns the Firebase project and click
**Allow**. If it asks about sending usage information, answer **n** or **y**; either is fine.

```bash
npm run deploy:rules
```
- If it asks to **grant permission for Storage to read Firestore** (or similar), answer **Y**.
  The photo-upload rules need it to check that you're the admin.
- It should finish with **"Deploy complete!"**

## 5. Start the website

```bash
npm run dev
```
When it says **Ready**, open these in your browser:

| What | Address |
|---|---|
| Website | <http://localhost:3000> |
| Admin panel | <http://localhost:3000/admin> |

Each page takes a few seconds the first time you open it while it's prepared. After that it's fast.

To stop the website, click the terminal and press **Ctrl + C**. To start it again later, go to the
folder (step 2) and run `npm run dev`.

## 6. Try it out

1. Go to **/admin** and sign in with the admin email and password you created in Firebase.
2. **Settings:** check the WhatsApp number (`919178861259`) and click **Test link**.
3. **Add product:** fill in a laptop, add a few photos and click **Publish**.
4. Open <http://localhost:3000> and look at the home page and **Refurbished Laptops**. Open the
   laptop and press **Enquire on WhatsApp**.
5. **To see the phone layout:** in Chrome, press **F12**, then click the phone/tablet icon at the
   top left of the panel that opens.

The catalogue is empty until you add your first laptop. That's expected; the site shows a
"New stock is being added" message instead.

## Troubleshooting

| Problem | Fix |
|---|---|
| `npm` / `node` is not recognised | Close and reopen the terminal after installing Node.js. On Windows, restart the computer if it still fails. |
| Catalogue says *"couldn't load the catalogue"* | Step 4 hasn't been done or didn't finish. Run `npm run deploy:rules` again. |
| Admin says *"not authorised"* | In Firebase → Firestore, the `admins` document ID must be **exactly** the user's UID from Authentication → Users. |
| *"Incorrect email or password"* | Use the user from Firebase → Authentication. Use **Forgot password?** to reset it. |
| Photo upload fails with a permission error | Firebase console → **Storage → Rules**. If a banner asks to let Storage access Firestore, click **Grant**. |
| Port 3000 in use | Run `npm run dev -- -p 3001` and open <http://localhost:3001>. |

## Optional: demo mode with sample laptops (advanced)

This runs a private copy of Firebase on your computer, filled with 9 sample laptops. Nothing
touches your real project. It needs **Java 25+** (<https://adoptium.net>).

Terminal 1:
```bash
npm run emulators
```

Terminal 2:
```bash
npm run seed:emulator
```

Terminal 2, after seeding finishes:
```bash
npm run dev:emulators
```

Demo admin login: `admin@gcube.test` / `test1234`
