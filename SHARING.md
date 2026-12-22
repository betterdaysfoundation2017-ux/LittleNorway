# Share Little Norway Foundation School demo

## Recommended: publish a link

An email link is easiest for a phone. Upload this folder to a static web host such as GitHub Pages or Netlify Drop, then email the HTTPS address. A PWA and its offline cache require HTTPS (or `localhost`); `file://` can open the demo but should not be treated as a reliable install/offline method.

### GitHub Pages

1. Create a GitHub repository.
2. Upload `index.html`, `styles.css`, `script.js`, `manifest.webmanifest`, `sw.js`, and `icon.svg`.
3. In repository Settings → Pages, choose Deploy from a branch and select the repository's main branch/root.
4. Wait for GitHub Pages, copy the URL, and email it.

### Netlify Drop

1. Open Netlify Drop.
2. Drag this entire folder into the upload area.
3. Copy the generated HTTPS URL and email it.

## Android

Open the HTTPS link in Chrome. Use the browser menu → Add to Home screen or Install app.

## iPhone/iPad

Open the HTTPS link in Safari. Tap Share → Add to Home Screen.

## Email attachment option

The included ZIP is a fallback for running on a computer or a phone with a local web-server/app that can serve HTTPS/localhost. Most phones cannot reliably open an extracted ZIP in a browser as a complete installable PWA. Emailing only the HTML/CSS/JS files is less reliable than publishing a link.

## Demo limitations

- Data is stored in browser local storage on that device/browser.
- Login, theme, and account settings are local demo controls, not secure authentication.
- Clearing browser data removes demo changes.
- The app should not be used for real confidential student or financial data without a server-backed authentication and database system.
