# Shilpa Dasari — Premium Content Creator & Brand Collaborator

Personal brand and portfolio website for Shilpa Dasari. Website Development & Business Support by Amersphere.

- Public pages: Home, About Shilpa, Services, Portfolio, UGC Studio, Brand Collaborations, Media Kit, Work With Me, Contact
- Studio Admin at `/admin` (PIN login, scrypt-hashed server-side, httpOnly signed session cookie)
- Enquiries, uploads and content live in a **private** Vercel Blob store connected only to this project; public media is streamed through `/api/media`
- One serverless function (`api/index.js`) serves every API route

## Develop

```bash
npm install
npm run build                 # regenerates the static pages and bundles in assets/
SD_MEMORY=1 ADMIN_PIN_SALT=… ADMIN_PIN_HASH=… SESSION_SECRET=… node tests/server.mjs
```

Static output is committed; Vercel serves it as-is (no build step).

## Environment (Vercel)

| Variable | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added automatically when the private Blob store is connected |
| `ADMIN_PIN_SALT`, `ADMIN_PIN_HASH` | Admin PIN hash (generate with `node scripts/gen-credential.mjs <path-outside-repo>`) |
| `SESSION_SECRET` | Signs admin sessions and media-kit download links |
| `GA4_ID` (optional) | GA4 Measurement ID; can also be set in Admin → Settings |

The admin PIN is never stored in this repository.

See `OWNER-GUIDE.md` for a plain-language guide and `CREDITS.md` for font licences.
