# Deploying The Four Cities without a local game server

## Selected host: GitHub Pages (2026-12-01)

The user selected option 2, GitHub Pages. `.github/workflows/pages.yml` prepares a **manual** Pages deployment from the locked source build. GitHub supplies the actual repository name to `GAME_BASE_PATH`, so Vite prefixes game scripts, styles, art, manifest, and service-worker scope for that repository's Pages URL. The workflow has no scheduled or push trigger. It has not been committed, pushed, or run, and there is no public link yet.

When publication is authorized, first commit and push the reviewed game changes and workflow to the intended GitHub repository. In that repository, set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**, then run **Actions → Deploy The Four Cities to GitHub Pages → Run workflow** on the pushed branch. Use the `page_url` reported by the deployment job; do not guess the address from the local Git remote, whose URL has an unusual double-dot suffix. Confirm the resulting HTTPS site loads on desktop and iPhone, portrait asks for rotation, landscape Start/play/Pause fit, sound unlocks after a tap, and a save survives refresh at that exact URL. Then check **Add to Home Screen → Open as Web App** on the iPhone. Installed iPhone behavior is pending until those steps are performed.

GitHub's [Pages source guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) describes the GitHub Actions source setting; [Vite's static deployment guide](https://vite.dev/guide/static-deploy.html) describes the repository base path. GitHub [documents plan and visibility conditions](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) for Pages, so check the repository's Pages availability before publication. A GitHub Pages URL is a different browser origin from the local Wi-Fi address: the existing iPhone save stays at the old origin and will not transfer automatically.

## Current build update (2026-12-01)

The user confirmed the Phase 0.5 landscape layout works on the real iPhone. The production build now generates `sw.js` and `registerSW.js` alongside the existing manifest, and separates Phaser from the game script. The PWA worker caches the app shell and menu art; large world and character images still need the network on first use. A local browser test confirmed registration, cache creation, and menu reload. The phone's `http://192.168.3.125` LAN address is not a secure origin for service-worker installation. Use a stable HTTPS host for Add to Home Screen and test its installed behavior there. Publishing has not occurred. The old file counts and size below are from the prior build.

**Historical status (2026-11-30):** The local mobile startup and layout repair was browser-tested. The user later confirmed the iPhone layout fix on 2026-12-01. The game has **not** been published; this guide prepares the built files for a stable hosting account.

## Fastest root-domain option: Netlify Drop

1. On this computer, open PowerShell and move into `C:\Users\USER\Documents\ChatGPT\Banking\harborline`.
2. Run `npm.cmd ci` if dependencies are missing. Then run `npm.cmd run build`. A successful build creates the `dist` folder. Do not upload `src`, `node_modules` or the project root in place of the built files.
3. Sign in to a Netlify account so the site can be managed and updated later. Open [Netlify Drop](https://app.netlify.com/drop) and drag the **`dist` folder** into the drop area. Netlify's [manual-deploy guide](https://docs.netlify.com/deploy/create-deploys/) says it publishes the prepared folder as static files and gives the site a `netlify.app` address.
4. Open the resulting HTTPS address on a desktop and a phone. Confirm the CSS loads, startup reaches the menu, the rotate screen appears in portrait, gameplay fills the intended landscape area, pause/Journal/Activities/City routes fit, and a saved game survives closing and reopening the same address in the same browser.
5. For a later update, rebuild locally and drag the new `dist` folder to the **same site's Deploys page**. Dropping it as a new site creates a different address and therefore a separate browser save origin.

The current `dist` contains **117 files totaling about 112.57 MB**. Netlify's [Drop quickstart](https://docs.netlify.com/start/quickstarts/netlify-drop-quickstart/) says uploads under 50 MB work best. If the browser upload stalls, use a Git-connected build or the provider's CLI after reviewing account terms; do not delete approved game art to make an upload appear successful. The default `base: '/'` paths in this build suit a root domain such as `https://YOUR-SITE.netlify.app/`.

## Other hosting paths

- **GitHub Pages repository URL:** Vite's [deployment guide](https://vite.dev/guide/static-deploy) requires `base: '/REPOSITORY_NAME/'` for `https://USERNAME.github.io/REPOSITORY_NAME/`. In this project, set `$env:GAME_BASE_PATH = '/REPOSITORY_NAME/'` in PowerShell, run `npm.cmd run build`, then run `Remove-Item Env:GAME_BASE_PATH`. Deploy that resulting `dist` to the matching repository path. Root-domain Pages sites can use the default base. The `vite.config.ts` setting validates the base path.
- **Vercel or another static host:** Set the project build command to `npm run build`, output folder to `dist`, and serve at the domain root unless a matching Vite base is configured. Verify the host's current free-tier and upload terms before publishing.

## Saves and iPhone display

The game saves to the browser's `localStorage` for the current site origin. A new HTTPS host has a different origin from the old `192.168.3.125` development address, so an existing phone save will **not** appear automatically there. Keep one stable hosted address for future visits and avoid clearing the browser's site data. This storage is local to a device/browser profile and is not a cloud backup or encrypted account save.

On iPhone, the browser may keep its address bar and tabs even after the game requests fullscreen. The built game includes an app manifest and Apple standalone display metadata. Apple documents [Add to Home Screen → Open as Web App](https://support.apple.com/en-az/guide/iphone/iphea86e5236/27/ios/27) as an app-like way to open a hosted site. Test it with the final HTTPS address; native iPhone behavior has not yet been observed after the repair.

**Publication requires a chosen hosting account and a final device check.** No deployment, public URL or uptime guarantee is claimed by this guide.
