![Frame 39264](https://github.com/user-attachments/assets/dd3d0f5d-3b19-496f-ac52-8547566103bc)

# Gml.Web.Client

Gml.Web.Client is a React dashboard for the Gml Launcher backend. Vite builds a static
single-page application. The deployed frontend needs an HTTP server and access to
the GML services on the same origin. Node.js is only used for development and builds.

## Development

Use Node.js 24 and npm. From the project root, run

```bash
npm ci
npm run dev
```

Open http://localhost:3000. To override local upstreams, copy `.env.example` to
`.env.development.local`, edit `DEV_BACKEND_URL` (default http://127.0.0.1:5002)
and `DEV_SKINS_URL` (default http://127.0.0.1:5086), then restart Vite.
These values stay on the development server.

In the complete backend checkout, use **GML Development** in Rider or run
`./scripts/dev.sh` from the backend root on Linux/macOS.

## Static deployment

```bash
npm run build
npm run preview
```

The build runs TypeScript checks and writes HTML, JavaScript, CSS, fonts and images
to `dist/`. Preview the result at http://localhost:4173. The `start` script is an
alias for local preview. Both preview commands expect an existing build.

For production, deploy the contents of `dist/` at the origin root or build
the included Nginx image with `docker build -t gml-web-frontend .`. Keep the
existing Angie upstream `gml-web-frontend:8081`. The image serves static files only.
Use `nginx.conf` as a reference for direct page loads, including
`/dashboard/profile/<name>?tab=files`. Revalidate HTML on every visit and
cache fingerprinted assets immutably. Deploy the directory as a unit.

Angie provides the following routing in production. Vite reproduces it during development.

- Forward `/api*`, `/swagger*`, `/ws*` and exact `/health` to Gml.Web.Api.
  Enable WebSocket upgrades for SignalR.
- Forward `/skins` and `/skins/*` to the skin service, removing the prefix.
- Check `/api/v1/settings/checkInstalled` for requests to `/` or the `/mnt` tree.
  A 2xx response redirects the root to `/mnt` and allows setup pages.
  Otherwise serve the root and redirect setup pages to it. Vite limits the check
  to three seconds.
- Serve all remaining requests from the frontend. Use HTTPS for secure refresh cookies.

Dashboard routes restore the session through `/api/v1/users/refresh` before loading
the dashboard. Access control remains the responsibility of the backend. Installed
login extensions can still provide JavaScript at `/api/v1/plugins/script/0`.
Only install trusted plugins, as they execute in the page and can access `window.GmlContext`.

## Checks

```bash
npm run lint
node tests/dev-proxy.mjs
npm run build
npx playwright install chromium
npm run test:static
```

The static tests use mocked API responses and a local preview. Set `STATIC_URL`
to run them against a standalone frontend container instead. Use the existing
Playwright configuration under `src/` for integration tests against a configured
development backend.

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a new branch (`git checkout -b feature/your-feature`)
3. Make your changes
4. Commit your changes (`git commit -m 'Add your feature'`)
5. Push to the branch (`git push origin feature/your-feature`)
6. Open a Pull Request

## License

This project is licensed under the [Apache License 2.0](LICENSE).

## Contact

For issues or questions, please open an issue on
the [GitHub Issues page](https://github.com/Gml-Launcher/Gml.Web.Client/issues).
