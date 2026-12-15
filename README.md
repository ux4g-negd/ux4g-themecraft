# UX4G Theme Craft — Run the Figma Plugin on Your PC

A step-by-step guide for getting the plugin running on a fresh Windows machine. Follow it top to bottom; each step has a verification command so you know it worked before moving on.

Estimated time: **15 minutes** (first time), **2 minutes** (everyday rebuild).

> Looking for how the plugin actually works inside, or what changed in 3.0? See **`PROJECT_HANDOVER.md`**.

---

## Step 1 — Install Node.js (one time only)

Node.js is the JavaScript runtime that builds the plugin.

1. Go to **https://nodejs.org**
2. Click the big green button labelled **"LTS"** (any current LTS is fine)
3. Run the downloaded `.msi` installer — accept all defaults, click Next through every screen
4. When it finishes, close any open PowerShell or Command Prompt windows (Node only shows up in *new* terminal windows)

**Verify it worked.** Open a new PowerShell window (Start → type "PowerShell" → Enter) and run:

```powershell
node --version
npm --version
```

You should see a version number for each (Node 20 or newer is fine). If you get *"node is not recognized"*, restart the PC and try again — the PATH variable needs a refresh.

---

## Step 2 — Install Figma Desktop (one time only)

The plugin only works in the **desktop app**, not the web version, because importing local plugin files isn't possible in the browser.

1. Go to **https://www.figma.com/downloads/**
2. Download **Figma for Windows**
3. Install and sign in with your work account

---

## Step 3 — Get the project folder

Get the project from whoever shared it with you — either:

- **From a Git repo:** open PowerShell, then
  ```powershell
  cd C:\dev
  git clone https://github.com/ux4g-negd/ux4g-themecraft.git
  ```
- **From a zip file:** unzip it to a location *outside OneDrive* — for example `C:\dev\ux4g-themecraft\`. Keeping it outside OneDrive avoids file-lock errors during the build step.

After this step, you should have a folder containing:

```
ux4g-themecraft/
├── manifest.json
├── dist/                    (the built plugin, already committed)
├── theme-craft-demo/        (the React UI source code)
├── PROJECT_HANDOVER.md      (how the plugin works internally)
└── README.md                (this file)
```

---

## Step 4 — Install the project's JavaScript dependencies

This downloads all the libraries the plugin needs (React, Vite, etc.) into a `node_modules/` folder. Only required the first time, and after pulling new code that changes `package.json`.

In PowerShell:

```powershell
cd "C:\dev\ux4g-themecraft\theme-craft-demo"
npm install
```

> Replace the path above with wherever you actually unzipped the project.

This takes 1–2 minutes. You'll see a lot of progress output ending with something like *"added 250 packages"*. Some warnings about *deprecated* or *moderate severity vulnerabilities* are normal — ignore them.

**Verify.** A new folder `node_modules/` should now exist inside `theme-craft-demo/`.

---

## Step 5 — Build the plugin

This compiles the React UI and the Figma sandbox code into two files Figma can load.

Still in the same PowerShell window:

```powershell
npm run build:plugin
```

Takes about 5 seconds. You should see output ending with:

```
✓ built in 1.6s
..\dist\code.js  24.5kb
⚡ Done in 9ms
```

**Verify.** Go up one folder and check that a `dist/` folder now exists with two files:

```powershell
cd ..
ls dist
```

Expected output:

```
code.js     ← ~24 KB
ui.html     ← ~430 KB
```

If you don't see both files, re-run `npm run build:plugin` from inside `theme-craft-demo/`.

---

## Step 6 — Import the plugin into Figma

1. Open the **Figma desktop app** (not the browser)
2. Open *any* file — a fresh blank one is fine
3. In the top menu bar: **Plugins → Development → Import plugin from manifest…**
4. Navigate to the project folder and select **`manifest.json`** (the file at the *root*, not inside `dist/`)
5. Click Open

A confirmation toast appears: *"UX4G Theme Craft has been imported"*.

**Verify.** Open the Plugins menu — there should now be an item **Plugins → Development → UX4G Theme Craft**.

---

## Step 7 — Run it

1. **Plugins → Development → UX4G Theme Craft**
2. The plugin window opens at 420×686 pixels
3. You should see the Colors tab loaded with the default UX4G palette

Pin it to the Figma toolbar by hovering the plugin name and clicking the bookmark icon — that way you don't need to hunt through the menu every time.

---

## Everyday use (after first setup)

You only need to redo Steps 5–7 (build + re-import isn't needed — Figma re-reads the same `dist/` folder each time the plugin launches).

**If you pull new code** from the team's repo:

```powershell
cd "C:\dev\ux4g-themecraft\theme-craft-demo"
git pull
npm install          # only if package.json changed
npm run build:plugin
```

Then in Figma: **Plugins → Development → Reset & restart UX4G Theme Craft**.

**Working on the UI itself** (developers only):

```powershell
cd "C:\dev\ux4g-themecraft\theme-craft-demo"
npm run dev
```

Open **http://localhost:5173** in your browser. The UI hot-reloads on every save — much faster than rebuilding the plugin. Once you're happy, run `npm run build:plugin` and reset-and-restart in Figma to test the real plugin.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `node : The term 'node' is not recognized…` | Node wasn't installed or you didn't open a fresh PowerShell window after install | Restart the PC, try again |
| `npm install` fails with `EBUSY` or "file in use" | OneDrive is locking files mid-install | Pause OneDrive sync, or move the project to `C:\dev\` outside OneDrive |
| `npm install` fails with permission errors | PowerShell is running as a regular user but a file needs admin access | Close PowerShell, right-click PowerShell → "Run as Administrator", try again |
| Figma says *"Manifest file is invalid"* | Either `dist/code.js` or `dist/ui.html` is missing, or you're pointing at the wrong manifest | Re-run `npm run build:plugin`, then verify both files exist in `dist/` |
| Figma menu doesn't show the plugin after import | Cached menu | Close and re-open the Figma file (the import is account-wide once accepted) |
| Plugin window opens but is blank | UI build is broken | Re-run `npm run build:plugin` — look at the output for red error lines |
| `npm run build:plugin` errors with `Cannot find module` | Dependencies weren't installed | Run `npm install` first |

If something else goes wrong: open PowerShell in `theme-craft-demo/`, run the failing command, and copy the *exact* error message to whoever set up the repo.

---

## What gets built and where

```
ux4g-themecraft/                   ← project root, contains manifest
├── manifest.json                  ← what Figma imports
├── dist/                          ← created by `npm run build:plugin`
│   ├── code.js                    ← Figma sandbox code (runs in Figma's QuickJS VM)
│   └── ui.html                    ← React UI, all JS+CSS inlined into one file
└── theme-craft-demo/              ← source code
    ├── src/                       ← React components, styles, library code
    │   └── plugin/code.ts         ← Figma sandbox source
    ├── package.json
    ├── vite.config.ts
    └── node_modules/              ← installed by `npm install`
```

`dist/` is regenerated on every build — never edit those files directly, always edit the source under `theme-craft-demo/src/`.

---

That's it. Welcome to the team — message #design-systems if anything's unclear.
