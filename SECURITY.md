# Security policy

Sthira runs entirely in the browser. It has no server, no accounts and no analytics, and camera video is processed on the device and never uploaded.

## Supported versions

Only the latest version on the `main` branch (the one live at https://sush0408.github.io/Sthira/) is supported.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately from this repository's **Security** tab using **Report a vulnerability**. If that option is not available, open an issue that says only that you have a security report and asks for a private contact, with no details.

Useful things to include: what you found, steps to reproduce, the browser and device, and what an attacker could do with it.

You can expect a first reply within 7 days. Sthira is maintained by volunteers, so fixes are made on a best-effort basis.

## Scope

In scope: anything that could expose camera video or saved sessions, run untrusted code in the page, or tamper with the files the app loads.

Out of scope: issues in the browser itself or in MediaPipe (report those upstream), and pose-tracking mistakes (open a normal issue for those).
