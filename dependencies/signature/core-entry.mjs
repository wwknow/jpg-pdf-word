import {PDF, P12Signer} from "@libpdf/core";
import {fromBER} from "asn1js";
import {ContentInfo, SignedData} from "pkijs";
import { PDFDocument, PDFName, PDFArray, PDFNumber, PDFDict, PDFHexString, PDFSignature as PDFSignature2 } from "./pdf-lib.esm.min.js";
var N = PDFName.of;
var eq = (a, b) => a.length === b.length && a.every((x2, i) => x2 === b[i]);
var report = (status, reason, extra = {}) => ({ status, reason, certificateTrust: "not-checked", revocation: "not-checked", trustedTimestamp: "not-checked", scope: "Single detached CMS signature covering the current file; not a PDF modification-policy, authenticity or legal-validity assessment.", ...extra });
async function read(bytes) {
  return PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
}
function signatures(d) {
  if (!d.catalog.has(N("AcroForm"))) return [];
  return d.getForm().getFields().filter((f) => f instanceof PDFSignature2).map((f) => {
    const v = f.acroField.dict.get(N("V"));
    return v === void 0 ? void 0 : d.context.lookup(v);
  }).filter(Boolean);
}
async function verifyPDF(bytes) {
  try {
    const d = await read(bytes), s = signatures(d);
    if (!s.length) return report("unsigned-or-unsupported", "No supported signed AcroForm field found");
    if (s.length !== 1 || !(s[0] instanceof PDFDict)) return report("inconclusive", "Multiple or unsupported signature fields");
    const sig = s[0], sub = sig.lookup(N("SubFilter"), PDFName).toString();
    if (!["/ETSI.CAdES.detached", "/adbe.pkcs7.detached"].includes(sub)) return report("inconclusive", "Unsupported signature format");
    const range = sig.lookup(N("ByteRange"), PDFArray);
    if (range.size() !== 4) return report("inconclusive", "Unsupported byte range");
    const [a, l, c3, n] = range.asArray().map((x2) => x2 instanceof PDFNumber ? x2.asNumber() : NaN);
    if (![a, l, c3, n].every(Number.isSafeInteger) || a !== 0 || l <= 0 || c3 <= l || n <= 0 || c3 + n > bytes.length) return report("inconclusive", "Invalid byte range");
    if (c3 + n !== bytes.length) return report("inconclusive", "Later bytes or incremental revisions present");
    if (c3 - l > 4 * 1024 * 1024) return report("inconclusive", "Signature container exceeds limit");
    const gap = new TextDecoder("ascii").decode(bytes.subarray(l, c3)).trim();
    if (!/^<[0-9a-fA-F\s]+>$/.test(gap)) return report("inconclusive", "Signature gap is not a single hexadecimal string");
    const h = gap.slice(1, -1).replace(/\s/g, "");
    if (h.length % 2) return report("inconclusive", "Odd hexadecimal length");
    const raw = Uint8Array.from(h.match(/../g) || [], (x2) => parseInt(x2, 16)), contents = sig.lookup(N("Contents"), PDFHexString).asBytes();
    if (!eq(raw, contents)) return report("inconclusive", "Signature field and byte gap differ");
    if (raw[0] !== 48 || raw.length < 2) return report("inconclusive", "Invalid CMS encoding");
    let len = raw[1], off = 2;
    if (len & 128) {
      const k2 = len & 127;
      if (k2 < 1 || k2 > 4 || raw.length < 2 + k2) return report("inconclusive", "Invalid DER length");
      len = 0;
      for (let j2 = 0; j2 < k2; j2++) len = len * 256 + raw[off++];
    }
    const end = off + len;
    if (end > raw.length || raw.subarray(end).some((x2) => x2 !== 0)) return report("inconclusive", "Invalid signature padding");
    const asn = fromBER(raw.slice(0, end).buffer);
    if (asn.offset !== end) return report("inconclusive", "CMS parsing failed");
    const ci = new ContentInfo({ schema: asn.result });
    if (ci.contentType !== "1.2.840.113549.1.7.2") return report("inconclusive", "Not CMS SignedData");
    const sd = new SignedData({ schema: ci.content });
    if (sd.signerInfos.length !== 1 || sd.encapContentInfo.eContent || sd.encapContentInfo.eContentType !== "1.2.840.113549.1.7.1" || !["2.16.840.1.101.3.4.2.1", "2.16.840.1.101.3.4.2.2", "2.16.840.1.101.3.4.2.3"].includes(sd.signerInfos[0].digestAlgorithm.algorithmId)) return report("inconclusive", "Unsupported CMS profile or digest");
    const content = new Uint8Array(l + n);
    content.set(bytes.subarray(0, l));
    content.set(bytes.subarray(c3, c3 + n), l);
    let ok;
    try {
      ok = await sd.verify({ signer: 0, data: content.buffer, checkChain: false, extendedMode: false });
    } catch {
      return report("inconclusive", "CMS verification failed or unsupported");
    }
    return report(ok === true ? "integrity-match" : "integrity-mismatch", ok === true ? "CMS cryptographic verification passed; trust is not established" : "CMS cryptographic verification failed", { subFilter: sub, coveredBytes: l + n, completeFileCoverage: true });
  } catch {
    return report("inconclusive", "PDF or signature structure could not be processed safely");
  }
}
async function signPDF(bytes, cert, password) {
  try {
    const d = await read(bytes);
    if (d.catalog.has(N("Perms")) || signatures(d).length || d.context.enumerateIndirectObjects().some(([, o]) => o instanceof PDFDict && (o.has(N("ByteRange")) || o.get(N("Type"))?.toString() === "/Sig"))) throw Error("Existing signature or certification detected; preserve original");
    const pdf = await PDF.load(bytes, { lenient: false });
    let signer;
    try {
      signer = await P12Signer.create(cert, password, { buildChain: false });
    } catch {
      throw Error("Certificate could not be opened; check its format and password");
    } finally {
      cert.fill(0);
    }
    const r = await pdf.sign({ signer, level: "B-B", digestAlgorithm: "SHA-256" });
    if (r.warnings?.length) throw Error("Signing engine returned warnings");
    const check = await verifyPDF(r.bytes);
    if (check.status !== "integrity-match") throw Error("Signature readback failed: " + check.reason);
    return r.bytes;
  } finally {
    cert.fill(0);
  }
}
export {
  signPDF,
  verifyPDF
};
