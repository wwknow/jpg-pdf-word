# JPG to PDF, PDF to Word & Free PDF Tools

[![PNG to WebP demo showing file selection, conversion, a side-by-side preview and download](https://controlcn.com/media/wwknow-pdf/png-to-webp.gif?v=92d672292cc8)](https://pdf.controlcn.com/png-to-webp)

[![Live demo](https://img.shields.io/badge/Live_demo-Open_WWKNOW_PDF-1463df?style=for-the-badge)](https://pdf.controlcn.com/)
[![Release](https://img.shields.io/github/v/release/wwknow/jpg-pdf-word)](https://github.com/wwknow/jpg-pdf-word/releases/latest)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose_v2-1769aa)](#run-with-docker)
[![License](https://img.shields.io/badge/license-Apache--2.0-257456)](LICENSE)

**WWKNOW PDF** brings 136 document and image tools into one self-hosted web app. [Try it online](https://pdf.controlcn.com/) or [run your own instance](#run-with-docker).

| What you want to do | Open a tool | Where files are processed |
| --- | --- | --- |
| Combine photos into a PDF | [JPG to PDF](https://pdf.controlcn.com/jpg-to-pdf) | Browser |
| Edit a PDF in Word | [PDF to DOCX](https://pdf.controlcn.com/pdf-to-docx) | Browser |
| Convert images in batches | [PNG to JPG](https://pdf.controlcn.com/png-to-jpg) · [JPG to PNG](https://pdf.controlcn.com/jpg-to-png) · [PNG to WebP](https://pdf.controlcn.com/png-to-webp) | Browser |
| Export a vector or WebP as PNG | [SVG to PNG](https://pdf.controlcn.com/svg-to-png) · [WebP to PNG](https://pdf.controlcn.com/webp-to-png) | Browser |
| Trace a logo into vector paths | [PNG to SVG](https://pdf.controlcn.com/png-to-svg) | Browser |

**Try the demo above.** Choose a PNG, set the quality, select **Process files**, compare the previews and download the WebP. For multiple files, you can download a ZIP.

<details>
<summary>View the homepage screenshot</summary>

![WWKNOW PDF homepage with language and theme selectors](https://controlcn.com/media/wwknow-pdf/home.png?v=0b3bfa1a6452)

</details>

## Run with Docker

With Docker Engine and Docker Compose v2 installed, run the following from a terminal.

```sh
git clone https://github.com/wwknow/jpg-pdf-word.git
cd jpg-pdf-word
docker compose up -d --build
```

Open [localhost:8080](http://localhost:8080/) on the deployment host. Check service status with `docker compose ps`. Stop with `docker compose down`. Only use `docker compose down -v` if you intend to remove the runtime socket volumes.

The first build fetches pinned npm dependencies, upstream containers and system packages. It requires no WWKNOW production credentials. For an HTTPS reverse proxy, configure `BIND_ADDRESS`, `PORT` and the exact comma-separated `PUBLIC_ORIGINS`. Keep converter backends private and avoid wildcard origins.

## Where your files go

Most tools process files in your browser. Office, advanced document formats and selected compliance conversions send files to the instance you use. On a self-hosted installation, those files stay on your infrastructure. Check the tool's processing notice before choosing sensitive files.

Conversion workers use isolated Unix sockets without external networking or production volumes. Resource-intensive tools enforce size, concurrency and timeout limits. Operators must provide privacy notices that describe their own deployment.

## Languages and conversion limits

The 15 language versions include [English](https://pdf.controlcn.com/), [简体中文](https://pdf.controlcn.com/zh/) and [繁體中文](https://pdf.controlcn.com/zh-TW/).

**Beta** translations include Arabic, Belarusian, Danish, German, Spanish, French, Indonesian, Italian, Dutch, Portuguese, Turkish and Vietnamese. Native-language review is pending. Refer to a base language if wording is unclear.

These image conversion tools support previews and ZIP downloads. The browser must support the selected encoder. Metadata and animation are discarded. ImageTracerJS approximates photos and transparency when tracing SVG paths and limits tracing to 1 megapixel.

Complex documents may lose formatting. Compare results against the original before relying on them. See the [research and benchmark dataset](https://github.com/wwknow/wwknow-pdf-benchmarks).

## License

First-party application source is licensed under [Apache-2.0](LICENSE). Dependencies retain their [separate licenses](THIRD_PARTY.md). The license grants no rights to WWKNOW trademarks.
