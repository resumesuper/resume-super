# Self-host ResumeSuper

The editor runs in a browser. The server only needs to deliver files. There is no document database to install or back up on the server. Each browser profile has its own drafts. Use a dedicated origin for the editor. Code served from other paths on the same origin can access the same drafts. The [project’s GitHub Pages and Worker setup](LAUNCH.md) is separate from this standalone guide.

## Try it locally with Docker Compose

From the project root, with Docker Compose installed, run

```sh
docker compose up --build --detach
```

Open [the editor’s home page](http://127.0.0.1:8080/) and create a fictional draft. The [Compose service](../compose.yaml) listens on the local loopback interface. It uses a read-only filesystem and a non-root user. The [Dockerfile](../Dockerfile) installs from the lockfile, builds the standalone site and copies only the resulting site into the Caddy runtime.

If you have Node installed, `node scripts/check-container.mjs` checks the routes, JavaScript responses, credits and missing-file handling. To stop the service, run

```sh
docker compose down
```

Rebuilding the container does not transfer or erase your browser drafts. Opening the development server on port 5173, switching between localhost and 127.0.0.1, or moving from HTTP to HTTPS opens a different store. [Back up your documents](GUIDE.md#keep-and-recover-drafts) before changing addresses.

## Use a static server

To build from a source checkout, use the Node version in [the version file](../.nvmrc) and run

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

The preview command is for local inspection. To use another server, copy the **contents** of `dist/` or extract the static ZIP at the site's root. Serve the files over HTTPS outside local development. Use a dedicated origin without unrelated applications or injected scripts. Opening the HTML file directly or hosting under a path such as `/resume/` is unsupported.

| Request | Expected file |
| --- | --- |
| `/` | `index.html` |
| `/dashboard/` | `dashboard/index.html` |
| `/editor/` | `editor/index.html` |
| `/LICENSE.txt` and `/third-party-notices.txt` | Both notices, unchanged |
| A missing asset | HTTP 404 |

Keep all paths intact, including fonts, template previews, images and the PDF worker. Serve JavaScript modules with a JavaScript MIME type. Enable directory indexes and avoid a catch-all rewrite to the homepage. The [Caddy configuration](../deploy/Caddyfile) is a local example. For a remote installation behind a proxy, terminate HTTPS at the proxy and keep the container on loopback.

## Check an upgrade

1. In a separate browser profile, create a fictional document. Export an editable backup, then open the editor directly and reload.
2. Tailor a copy, download both PDF styles and confirm the original is unchanged. Restore the backup in another profile. Repeat in Indonesian if you changed interface text.
3. Replace the site as one version. Keep previous hashed assets available for tabs already open until they can finish or reload. Revalidate HTML and non-versioned files.
4. If saving, recovery or export breaks, pause the rollout. Offer a backup before any troubleshooting. Check [storage compatibility](product/DELIVERY.md#recovery-and-rollback) before rolling back. Never clear browser data as a first step.

The standard build disables AI sign-in and generation. Public job-link import still contacts the selected board after confirmation. Pasting a posting avoids that request. See the [data guide](../PRIVACY.md) and the [optional development pilot](../backend/README.md).
