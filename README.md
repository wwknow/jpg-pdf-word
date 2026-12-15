# JPG to PDF, PDF to Word & Free PDF Tools

WWKNOW's self-hosted document toolkit. Official online service: https://pdf.controlcn.com/
Research and benchmark dataset: https://github.com/wwknow/wwknow-pdf-benchmarks

**Source distribution — build and deploy on your own infrastructure.**

The source catalog defines 134 tools and builds 15 language versions. English, Simplified Chinese and Traditional Chinese are the base languages. Twelve additional translations are available as **Beta** (Arabic, Belarusian, Danish, German, Spanish, French, Indonesian, Italian, Dutch, Portuguese, Turkish and Vietnamese). Full semantic and native-language review remains pending; use the base-language version if wording is unclear. Sample-based functional coverage does not guarantee fidelity for every input format or complex document.

## Image conversion

PNG to JPG, JPG to PNG, PNG to SVG and PNG to WebP run locally in the browser. Batch conversion, previews and ZIP downloads are included. SVG uses ImageTracerJS to create vector paths; it approximates photos and transparency, and traces large inputs at up to 1 megapixel. The browser must support the selected encoder. Metadata and animation are not retained.

## Build and run

Install Docker Engine with Docker Compose v2. In the repository root:

```sh
docker compose up -d --build
```

Open http://localhost:8080/ on the deployment host. A first build fetches pinned npm dependencies and upstream container and system packages. The build does not require WWKNOW production credentials or services. Configure BIND_ADDRESS, PORT and the exact comma-separated PUBLIC_ORIGINS if serving via an HTTPS reverse proxy. Do not expose the converter backends directly or use wildcard origins. Files sent to server conversion tools are processed by the instance you are using, not forwarded to the official WWKNOW service. Self-hosted operators must provide accurate privacy notices for their own infrastructure.

Most tools process locally in the browser; office, advanced document formats and selected compliance conversions upload to your own instance. Resource-intensive tools have size, concurrency and timeout limits. Conversion workers run without external networking, use isolated Unix sockets and do not use production volumes.

Stop the deployment with `docker compose down`. Use `docker compose down -v` only when you intend to remove this project's runtime socket volumes.

## License

First-party application source: Apache-2.0. Dependencies retain their separate licenses; see THIRD_PARTY.md. The license does not grant rights to WWKNOW trademarks.
