## New in v1.1.0

- PNG to JPG, JPG to PNG, PNG to SVG and PNG to WebP.
- Local browser conversion, batch downloads, image previews and ZIP export.
- 134 tools, 15 languages and 2,010 tool pages.
- Real SVG vector tracing using ImageTracerJS 1.2.6 (Unlicense), with adjustable color count and detail.
- Five browser regression suites passed (81 checks). Four new image conversions also verified against deployed production assets.

SVG tracing is approximate, especially for photos and transparency. Large images are reduced to 1 megapixel for tracing. Browser encoder support is required. Metadata and animation are not preserved. Twelve non-base translations remain beta.

## Self-hosting

Download the source for this tag, then download compose.ghcr.yaml into the source directory and run:

    docker compose -f compose.ghcr.yaml up -d

The prebuilt images support Linux amd64. The original v1.0.0 corresponding-source archives remain applicable to the unchanged third-party OS and runtime component versions. The new ImageTracerJS source and notice are included in this release source and frontend image. See THIRD_PARTY.md and binary-manifest.json.

Official service: https://pdf.controlcn.com/
