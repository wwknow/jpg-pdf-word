import {init} from './vendor/embedpdf-2.15.1/index.browser.js';
import {recolorText} from './native-pdf-core.mjs';
self.onmessage=async ({data:{bytes,color}})=>{try{const r=await fetch(new URL('./vendor/embedpdf-2.15.1/pdfium.wasm',import.meta.url));if(!r.ok)throw Error('PDF engine unavailable');const api=await init({wasmBinary:await r.arrayBuffer()});api.PDFiumExt_Init();const result=recolorText(api,new Uint8Array(bytes),color);self.postMessage({bytes:result.bytes},[result.bytes.buffer]);}catch(e){self.postMessage({error:String(e.message||e)})}};
