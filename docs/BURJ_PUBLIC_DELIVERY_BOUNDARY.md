# Burj public delivery boundary

Status: implementation foundation. This document defines the public build
surface; it does not authorize cPanel upload, DNS changes, mail changes, or
production cutover.

## Object and role

`burj-public` is the public door: the outward Burj face currently expressed by
`app/page.tsx`. It is a static manifestation artifact built from GitHub and is
not the Burj FRE book, not the FIELD source vault, and not the Spinning Top
itself.

The aligned FIELD documents describe Burj FRE as a DOJO manifestation surface:
it displays approved projections and does not become source authority. The
Spinning Top provides the geometry and return discipline; it is not a website
route or an extra public bundle.

## Delaminated layers

| Layer | Repository / residence | Public build treatment |
| --- | --- | --- |
| Burj public door | `app/`, named public components | Allowed and statically exported |
| Burj FRE book and manifestation | `pages/api/v1/`, FRE modules and related contracts | Excluded; separate project boundary |
| Sovereignty / forensic routes | `pages/api/sovereignty/`, `pages/sovereignty/` | Excluded; preserve for separate read-only work |
| WordPress and historical material | `original-content/`, `prisma/`, legacy paths and databases | Excluded; preserve source and provenance |
| Spinning Top / DOJO | FIELD runtime and governing contracts | Governs discipline; never copied into the public site |
| Mail and DNS | Provider/account services | No workflow step changes them |

The presence of a historical filename, route, or tool is not itself a finding
about intent or current activity. Preserve it as an object and investigate it
in its own lane.

## Build boundary

`config/burj-public.json` is the machine-readable allowlist. The build script
creates a disposable workspace containing only the allowed source roots and
support files, then runs the static Next.js build there. The mixed root
`pages/` tree is never copied into that workspace, so API, CRM, sovereignty,
and FRE routes cannot enter the public artifact by route convention alone.

The public config uses:

```text
output: export
images.unoptimized: true
```

The public packaging workspace uses `config/layout.public.tsx` rather than
fetching Google Fonts at build time. It keeps the public metadata and the
system-font fallback contract while making the artifact independent of a
third-party font response. The canonical application layout remains separate
and is not rewritten by this build.

The public artifact is `out/`. `scripts/verify-public-artifact.mjs` checks its
top-level shape, expected title, and forbidden route/data terms before the
workflow publishes it.

## Delivery cycle

The first GitHub Actions workflow deliberately ends at artifact publication:

1. observe the exact GitHub source commit;
2. build the allowlisted public boundary;
3. validate the static artifact;
4. emit a release manifest and fingerprint;
5. retain the artifact in GitHub Actions for a later, separately authorized
   staging adapter.

There is no SSH, cPanel, DNS, mail, provider, or production step in this
workflow. A later cPanel adapter must consume the immutable artifact and record
its own preview, acceptance, and rollback receipt.

## Local commands

```bash
npm install
npm run build:public
npm run verify:public
```

The current working tree contains a pre-existing `package-lock.json` change.
The workflow records its lockfile hash and currently uses `npm install` without
running package install scripts until the lockfile is reconciled. A later
reproducibility gate can promote this to `npm ci` once the lockfile and package
manifest are intentionally seated together.
