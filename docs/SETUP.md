# Windows setup and first run

This guide targets the Windows 11 setup established in the conversation. Use **PowerShell**, opened normally from Start. Administrator mode is not needed for project commands. The game's folder is:

```text
C:\Users\USER\Documents\ChatGPT\Banking\harborline
```

## 1. Verified tools and official downloads

The user reported Node.js `24.21.0`, npm `11.19.0`, Git `2.56.0.windows.2`, and VS Code `1.134.0` x64. These are observed versions, not instructions to reinstall them. Download pages and framework documentation were checked on 2026-10-10.

| Tool              | When needed                          | Official source and installation choice                                                                                                                                                       |
| ----------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js LTS + npm | Now; verified                        | [Node.js downloads](https://nodejs.org/en/download). Windows x64 MSI, LTS channel; retain npm and Add to PATH. npm is included. Native-module extras are not needed for this milestone.       |
| VS Code           | Now; verified                        | [VS Code downloads](https://code.visualstudio.com/download). Windows x64 stable installer; enable Add to PATH.                                                                                |
| Git               | Now; verified                        | [Git for Windows](https://git-scm.com/install/windows). x64 setup; VS Code as editor; command-line and third-party PATH option.                                                               |
| Desktop browser   | Now; verify by opening the game      | Use an existing up-to-date browser. [Firefox's official download](https://www.mozilla.org/en-US/firefox/new/) is one free option if needed. Check its About screen for version/update status. |
| Tiled             | Later map-authoring task; unverified | [Tiled downloads](https://www.mapeditor.org/download.html). Choose the stable Windows build and default installation location. Launch it and record Help → About before using it.             |
| Krita             | Later original-art task; unverified  | [Krita downloads](https://krita.org/en/download/). Choose the stable Windows installer from the official site. Launch it and record Help → About before using it.                             |

After installing a tool that changes PATH, close and reopen PowerShell and VS Code. Restart Windows only if the installer requests it. Recheck tools with:

```powershell
node --version
npm.cmd --version
git --version
code --version
```

Each command prints that program's version. Using `npm.cmd` avoids PowerShell trying to run the `npm.ps1` wrapper; do not weaken the system execution policy just to run npm.

To repeat the operating-system and free-space checks:

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, OSArchitecture
Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name='FreeGB';Expression={[math]::Round($_.Free / 1GB, 1)}}
```

The first reads Windows information; the second shows free space in gigabytes. Tiled/Krita may not add themselves to PATH, so their About screens are more reliable than guessing an executable command.

## 2. Open the project already created for you

Run one command at a time:

```powershell
Set-Location -LiteralPath 'C:\Users\USER\Documents\ChatGPT\Banking\harborline'
```

This leaves `C:\WINDOWS\System32` and enters the game folder. All remaining project commands run here.

```powershell
code .
```

This opens the full game folder in VS Code. Use its Explorer to open a file and read its complete contents.

```powershell
npm.cmd ci
```

This installs the versions in the existing `package-lock.json`. It needs internet access the first time. It replaces an existing `node_modules` dependency folder but does not rewrite your source. Once dependencies are installed, you need not run it every time you play.

## 3. Start, stop, and restart

```powershell
npm.cmd run dev
```

Wait for Vite's local-address message, then open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) in the browser. The page is served by the local process; double-clicking `index.html` is not the development workflow. Keep the terminal open. Editing a source file causes Vite to update the browser or reload it.

Choose the start button. Move with WASD/arrows, sprint with Shift, and approach the noticeboard to press E. Use Escape for pause/back. Confirm the scene, movement, camera, and menus using [TESTING.md](../TESTING.md).

To stop, click the terminal and press **Ctrl+C**. If PowerShell asks whether to terminate the batch job, type **Y** and press Enter. Restart using `npm.cmd run dev`, then refresh the browser.

The development port is fixed. If 5173 is occupied, first check whether this game's existing terminal is still running. Stop that known process; do not kill unknown processes. Share the exact error if the cause is unclear.

## 4. Validate and preview a production build

Stop the development server, or open a second PowerShell terminal in the same game folder. Run separately:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run format:check
npm.cmd run build
```

Stop at a failure and preserve the full output for diagnosis. A successful build creates `dist/`, a generated folder containing the browser-ready files. Do not edit generated files directly.

```powershell
npm.cmd run preview
```

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/). This serves the most recent `dist/` build locally. Rebuild after source changes before testing preview again. Stop preview with Ctrl+C. The preview server is a local check; hosting is a later milestone.

## 5. What the setup consists of

Phaser 3 is a JavaScript/TypeScript framework installed **inside the project through npm**. It is not a separate desktop game editor. Its own package includes TypeScript definitions. The project uses Phaser's Arcade Physics for simple bodies and collisions. [Official Phaser installation guide](https://docs.phaser.io/phaser/getting-started/installation).

Vite supplies the development server and build pipeline; TypeScript supplies static checking. The official Vite guide documents the `vanilla-ts` template and Node.js compatibility. The verified Node 24 LTS satisfies the documented minimum. [Official Vite getting-started guide](https://vite.dev/guide/).

For learning, these are the equivalent initial commands for a **new empty project**, not commands to repeat over this delivered project:

```powershell
# Reference only: run from an empty parent folder when making a separate project.
npm.cmd create vite@latest harborline -- --template vanilla-ts
Set-Location -LiteralPath '.\harborline'
npm.cmd install phaser@3
npm.cmd install -D typescript@~6.0.0 vite
```

The scaffold command creates the folder, `Set-Location` enters it, and the install commands add runtime/development dependencies. `phaser@3` preserves the requested engine major. The delivered project also includes ESLint, Prettier, scripts, configuration, and the game source. Use the delivered `package.json` and lockfile to reproduce it; the generic scaffold alone does not include the game.

Important files: `package.json` defines commands, dependencies, and Vite's local serving options; `package-lock.json` records exact resolutions; TypeScript configuration defines checking; `src/main.ts` initializes the game; the client scene assembles the player and world. TypeScript 6.0 is selected for the linter's supported version range; see [DECISIONS.md](../DECISIONS.md). [ARCHITECTURE.md](../ARCHITECTURE.md) explains each code directory.

## 6. Local Git workflow

Git records reviewable snapshots. GitHub is optional and is not configured by these instructions. From the game folder, inspect:

```powershell
git status
git diff
```

Check that Git reports the intended game repository. If no repository exists, initialize only the game folder with `git init -b main`; do not initialize or alter the neighboring Banking project. `PROJECT_STATUS.md` records whether initialization was actually performed.

Before a significant change, create a branch:

```powershell
git switch -c codex/player-animation
```

Use a new descriptive name for each task. Inspect the diff, run relevant checks, then stage only the files for the task. For example, for an intentional README-only change:

```powershell
git add -- README.md
git diff --cached
git commit -m "Clarify local startup instructions"
```

If Git requests author identity, configure the name and email you want recorded in this repository using `git config user.name` and `git config user.email` with your chosen values. Do not invent an identity. Local commits are not an off-device backup; choosing a remote or another backup method is a separate step.

## 7. Tools to defer

- **Tiled and Krita:** introduce and verify them for the first authored map/art task; current geometry needs neither.
- **GitHub Desktop:** optional visual Git interface if the command line becomes a barrier.
- **Pixel-art tools:** consider a dedicated editor only when the art workflow needs it; Krita can cover initial original drawing.
- **Audacity:** useful when recording/editing the first sound effects.
- **PostgreSQL and pgAdmin:** add for durable online data, after local gameplay and saves exist.
- **Docker Desktop:** evaluate only if a repeatable multi-service development setup justifies it.
- **Redis:** add only for a measured caching, queue, presence, or scaling need.
- **AI coding tools:** this connected Codex session can work on the game. Other tools' installations, accounts, repository access, and current costs are unverified. Compare official capabilities and pricing when there is a concrete task; no additional subscription is needed now. The `AI/` files provide explicit manual handoffs.
- **Hosting/deployment:** later, after a tested release build and an agreed publishing plan.

## 8. If something fails

For “not recognized,” reopen the terminal after installation and rerun the version command. For a missing `package.json`, run the exact folder-change command from step 2. For a blank page, check that the server is running, then open F12 → Console and copy the full error. For a dependency/network error, copy the npm output; do not delete source or the lockfile to guess at a fix.

When asking for help, send the command, complete error output, and what you expected to happen. A screenshot can help with visual problems. Do not paste tokens or unrelated private files.

## Phone play over Wi-Fi

Follow the phone instructions in [README.md](../README.md). `npm.cmd run dev:mobile` binds the server to all network interfaces so a phone on the same private Wi-Fi can load it. Use the printed Network address. Stop with Ctrl+C; normal `dev` remains loopback-only. `preview:mobile` similarly shares the last production build on port 4173. No firewall settings are changed automatically.
