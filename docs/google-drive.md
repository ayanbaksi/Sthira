# Turning on Google Drive backup

Drive backup is built in but hidden until the site has a Google OAuth client ID. Whoever runs the site creates it once. It is free.

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project called Sthira.
2. APIs & Services > Library: enable **Google Drive API**.
3. Google Auth Platform (OAuth consent screen): External, app name Sthira, home page `https://sush0408.github.io/Sthira/`, privacy policy `https://sush0408.github.io/Sthira/privacy.html`.
4. Data access: add only the scope `https://www.googleapis.com/auth/drive.file`.
5. Clients > Create client > Web application. Authorised redirect URI, with the slash at the end: `https://sush0408.github.io/Sthira/`
6. Put the client ID in `config.js` and push. It is public by design: there is no client secret, so never add one.
7. Audience: publish the app. Until then only the test users you list can connect.

For local testing, add `http://localhost:8000/` as a second redirect URI.

## How it works

`drive.js` sends the person to Google and back, checks the `state` value, and keeps the one-hour token in memory only. It reads `Sthira practice data.json` if there is one, merges it with the log on the device (`merge` in `progress.js`), and writes the result back. Nothing practised on either side is lost, and a session you deleted stays deleted. A file it cannot read is never overwritten.
