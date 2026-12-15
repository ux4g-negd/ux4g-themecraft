# UX4G Theme Craft — Run the Figma Plugin on Your Machine

A step-by-step guide for getting the plugin running from scratch, on **Windows or macOS**. Follow it top to bottom; each step has a verification command so you know it worked before moving on. Where the two differ, both are given — do the one for your machine and ignore the other.

Estimated time: **15 minutes** (first time), **2 minutes** (everyday rebuild).

> Looking for how the plugin actually works inside, or what changed in 3.0? See **`PROJECT_HANDOVER.md`**.

---

## Step 1 — Install Node.js (one time only)

Node.js is the JavaScript runtime that builds the plugin.

**On Windows**

1. Go to **https://nodejs.org**
2. Click the big green button labelled **"LTS"** (any current LTS is fine)
3. Run the downloaded `.msi` installer — accept all defaults, click Next through every screen
4. When it finishes, close any open PowerShell or Command Prompt windows (Node only shows up in *new* terminal windows)

**On macOS**

1. Go to **https://nodejs.org**
2. Click the big green button labelled **"LTS"** and run the downloaded `.pkg` installer
3. Or, if you already use Homebrew: `brew install node`
4. Close and reopen Terminal afterwards

**Verify it worked.** Open a new terminal — PowerShell on Windows (Start → type "PowerShell"), Terminal on macOS (Cmd+Space → type "Terminal") — and run:

```bash
node --version
npm --version
```

You should see a version number for each (Node 20 or newer is fine). If the command isn't found, the terminal is still using its old settings: on Windows restart the PC, on macOS quit Terminal with Cmd+Q and reopen it.

---

## Step 2 — Install Figma Desktop (one time only)

The plugin only works in the **desktop app**, not the web version, because importing local plugin files isn't possible in the browser.

1. Go to **https://www.figma.com/downloads/**
2. Download **Figma for Windows** or **Figma for Mac**, whichever matches your machine
3. Install and sign in with your work account

---

## Step 3 — Get the project folder

Get the project from whoever shared it with you — either:

- **From the Git repo**

  Windows (PowerShell):
  ```powershell
  cd C:\dev
  git clone https://github.com/ux4g-negd/ux4g-themecraft.git
  ```

  macOS (Terminal) — `git` comes with the Xcode command line tools; if it is missing, macOS offers to install them the first time you run it:
  ```bash
  mkdir -p ~/Developer && cd ~/Developer
  git clone https://github.com/ux4g-negd/ux4g-themecraft.git
  ```

- **From a zip file:** unzip it somewhere that is **not** synced by a cloud drive. On Windows that means outside OneDrive, for example `C:\dev\ux4g-themecraft\`. On macOS it means outside a Desktop or Documents folder that iCloud Drive is syncing, for example `~/Developer/ux4g-themecraft/`. Sync services lock files mid-build and cause errors that look like permission problems.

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

Windows (PowerShell):
```powershell
cd "C:\dev\ux4g-themecraft\theme-craft-demo"
npm install
```

macOS (Terminal):
```bash
cd ~/Developer/ux4g-themecraft/theme-craft-demo
npm install
```

> Replace the path above with wherever the project actually lives on your machine.

This takes 1–2 minutes. You'll see a lot of progress output ending with something like *"added 250 packages"*. Some warnings about *deprecated* or *moderate severity vulnerabilities* are normal — ignore them.

**Verify.** A new folder `node_modules/` should now exist inside `theme-craft-demo/`.

---

## Step 5 — Build the plugin

This compiles the React UI and the Figma sandbox code into two files Figma can load.

Still in the same terminal window, on either platform:

```bash
npm run build:plugin
```

Takes about 5 seconds. You should see output ending with:

```
✓ built in 1.6s
..\dist\code.js  24.5kb
⚡ Done in 9ms
```

**Verify.** Go up one folder and check that a `dist/` folder now exists with two files:

```bash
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
3. In the menu: **Plugins → Development → Import plugin from manifest…**
   (on Windows this is in Figma's own menu bar inside the window; on macOS it is in the Mac menu bar at the top of the screen)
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
# Windows
cd "C:\dev\ux4g-themecraft\theme-craft-demo"
git pull
npm install          # only if package.json changed
npm run build:plugin
```

```bash
# macOS
cd ~/Developer/ux4g-themecraft/theme-craft-demo
git pull
npm install          # only if package.json changed
npm run build:plugin
```

Then in Figma: **Plugins → Development → Reset & restart UX4G Theme Craft**.

**Working on the UI itself** (developers only):

```bash
# Windows: cd "C:\dev\ux4g-themecraft\theme-craft-demo"
# macOS:   cd ~/Developer/ux4g-themecraft/theme-craft-demo
npm run dev
```

Open **http://localhost:5173** in your browser. The UI hot-reloads on every save — much faster than rebuilding the plugin. Once you're happy, run `npm run build:plugin` and reset-and-restart in Figma to test the real plugin.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| **Windows:** `node : The term 'node' is not recognized…` | Node wasn't installed, or you didn't open a fresh PowerShell window after install | Restart the PC, try again |
| **macOS:** `zsh: command not found: node` | Same thing — the terminal was open before Node was installed | Quit Terminal fully (Cmd+Q) and reopen it |
| `npm install` fails with `EBUSY` or "file in use" | OneDrive is locking files mid-install | Pause OneDrive sync, or move the project to `C:\dev\` outside OneDrive |
| **macOS:** `npm install` hangs or fails oddly in Desktop/Documents | iCloud Drive is syncing the folder mid-build | Move the project to `~/Developer/` |
| `npm install` fails with permission errors | The terminal doesn't have the access it needs | **Windows:** right-click PowerShell → "Run as Administrator". **macOS:** do *not* use `sudo npm install` — move the project somewhere you own, like `~/Developer/`, and run it again |
| Figma says *"Manifest file is invalid"* | Either `dist/code.js` or `dist/ui.html` is missing, or you're pointing at the wrong manifest | Re-run `npm run build:plugin`, then verify both files exist in `dist/` |
| Figma menu doesn't show the plugin after import | Cached menu | Close and re-open the Figma file (the import is account-wide once accepted) |
| Plugin window opens but is blank | UI build is broken | Re-run `npm run build:plugin` — look at the output for red error lines |
| `npm run build:plugin` errors with `Cannot find module` | Dependencies weren't installed | Run `npm install` first |

If something else goes wrong: open a terminal in `theme-craft-demo/`, run the failing command, and copy the *exact* error message to whoever set up the repo.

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
