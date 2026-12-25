# Third-party components

The Apache-2.0 license covers first-party application source only. This repository is intended to distribute source and build recipes, not prebuilt OS images, installed dependencies or browser binaries.

## Browser components

| Component | Locked version | License / notices |
| --- | --- | --- |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT |
| [PDF.js](https://github.com/mozilla/pdf.js) | 5.4.624 | Apache-2.0; preserve bundled CMap, font, and WASM notices |
| [ImageTracerJS](https://github.com/jankovicsandras/imagetracerjs) | 1.2.6 | Unlicense; original source, notice and verified package inventory in src/image-conversion/ |
| [fflate](https://github.com/101arrowz/fflate) | 0.8.2 | MIT |
| [QPDF WASM](https://github.com/arshad-shah/qpdf-wasm) | 0.1.0 | MIT wrapper; QPDF 12.2.0 Apache-2.0; zlib and libjpeg-turbo notices |
| [Tesseract.js](https://github.com/naptha/tesseract.js) | 6.0.1 | Apache-2.0 |
| Tesseract.js-core | 6.1.2 | Apache-2.0; package notices |
| OCR model packages | 1.0.0 | MIT package metadata; upstream trained data Apache-2.0, see [tessdata_best](https://github.com/tesseract-ocr/tessdata_best) |
| [EmbedPDF PDFium](https://github.com/embedpdf/embed-pdf-viewer) | 2.15.1 | MIT package and PDFium notices |
| [LibPDF](https://github.com/libpdf-js/core) | 0.5.4 | MIT package metadata, see locked source links |
| Certificate dependencies | locked | MIT, BSD, Zlib, BlueOak and 0BSD; see inventory |
| Mail parser dependencies | locked | MIT, MIT-0, BSD, Apache-2.0; see inventory |

See package locks and third-party-npm.json for exact versions, registry locations and integrity values. Builds generate the applicable browser notices in the web root, including PDFium, QPDF, OCR, signature and mail packages. Fonts retain the original SIL OFL or BSD notices.

## System and container dependencies

The Dockerfiles use public upstream base images and Debian packages, including Calibre, Poppler, libheif, libgxps, librsvg, Python libraries and fonts. Office uses the pinned upstream Gotenberg image. These are independent components invoked through process or HTTP boundaries, and retain their own licenses.

A source-only release does not publish a custom compiled container image. Before distributing a prebuilt image, perform a separate OS/component license and corresponding-source review, including GPL-family components. Do not rely on this file alone as a certification of binary redistribution compliance.

## Distribution scope

The application is an independent implementation. The legacy PDFusion application is not included in this source distribution. Third-party package versions and integrity hashes are listed in the included lockfiles and third-party-npm.json. The application license does not replace the licenses or attribution requirements of those components. The source distribution excludes installed third-party binaries, private operational files, generated sites and container images. The Docker build retrieves upstream components and retains their notices. Prebuilt image redistribution requires a separate review and access to corresponding source where required; no blanket binary redistribution clearance is asserted.
