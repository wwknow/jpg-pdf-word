## New in v1.2.0

- Convert SVG or WebP images to PNG locally in your browser, one file at a time or as a batch. The existing PNG-to-SVG and PNG-to-WebP tools remain available.
- Preserve transparency, optionally set dimensions, preview results and download individual files or a ZIP. Only static, bounded SVG shapes and text are accepted (2 MiB input; no scripts, stylesheets, or external resources); animated WebP is rejected. Conversion to PNG cannot recover detail lost by earlier compression.
- 136 tools, 15 languages and 2,040 tool pages. All six automated browser regression suites (107 checks) passed; 30 new production-language entries also verified. Temporary self-signed PDF signing and cryptographic integrity checks passed (not CA trust).
- The 12 non-base translations remain beta. English, Simplified Chinese and Traditional Chinese are the base languages.

## Self-hosting

Download the source for this tag and the attached compose.ghcr.yaml. In the source directory, run:

    docker compose -f compose.ghcr.yaml up -d

The prebuilt images target Linux amd64. Unchanged dependencies retain the v1.0.0 corresponding-source archives; the updated Debian Expat security package uses the new exact corresponding-source supplement attached here. See THIRD_PARTY.md, binary-manifest.json and the images' corresponding-source notices for exact component versions and source availability.

Official service: https://pdf.controlcn.com/
