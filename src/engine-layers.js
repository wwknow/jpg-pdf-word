import {PDFDocument,PDFName,PDFDict,PDFArray,PDFRef,PDFString,PDFHexString} from './vendor/pdf-lib.esm.min.js';
const N=PDFName.of;
async function load(file){
 if(!file||!file.size||file.size>50*1024*1024)throw Error('Choose one PDF up to 50 MB');
 return PDFDocument.load(new Uint8Array(await file.arrayBuffer()),{updateMetadata:false});
}
function obj(d,dict,name,Type,required=false){
 const raw=dict.get(N(name));if(raw===undefined){if(required)throw Error('Missing optional content '+name);return undefined}
 const v=d.context.lookup(raw);if(!(v instanceof Type))throw Error('Unsupported optional content '+name);return v;
}
function refs(arr){if(!arr)return [];const a=arr.asArray();if(a.some(x=>!(x instanceof PDFRef)))throw Error('Unsupported optional content reference');const ids=a.map(x=>x.toString());if(new Set(ids).size!==ids.length)throw Error('Duplicate optional content reference');return ids;}
function inspect(d){
 const oc=obj(d,d.catalog,'OCProperties',PDFDict);if(!oc)return {groups:[],editable:false,reason:'no-layers'};
 const groups=obj(d,oc,'OCGs',PDFArray,true),rr=groups.asArray(),ids=refs(groups);if(rr.length>256)throw Error('Maximum 256 optional content groups');
 const cfg=obj(d,oc,'D',PDFDict,true),base=obj(d,cfg,'BaseState',PDFName)?.toString()||'/ON';
 const on=refs(obj(d,cfg,'ON',PDFArray)),off=refs(obj(d,cfg,'OFF',PDFArray)),locked=refs(obj(d,cfg,'Locked',PDFArray));
 if(!['/ON','/OFF','/Unchanged'].includes(base)||[...on,...off,...locked].some(id=>!ids.includes(id))||on.some(id=>off.includes(id)))throw Error('Malformed optional content configuration');
 const radio=obj(d,cfg,'RBGroups',PDFArray),rb=radio?radio.asArray().map(a=>{const v=d.context.lookup(a);if(!(v instanceof PDFArray))throw Error('Invalid layer radio group');return refs(v)}):[];
 if(rb.some(a=>a.some(id=>!ids.includes(id))))throw Error('Unknown radio group layer');
 const as=obj(d,cfg,'AS',PDFArray);let reason=base==='/Unchanged'?'unchanged-base':as?.size()?'automatic-usage':null;
 const list=rr.map((ref,i)=>{const dict=d.context.lookup(ref);if(!(dict instanceof PDFDict)||obj(d,dict,'Type',PDFName)?.toString()!=='/OCG')throw Error('Invalid optional content group');const name=d.context.lookup(dict.get(N('Name')));if(!(name instanceof PDFString||name instanceof PDFHexString))throw Error('Invalid layer name');const id=ids[i];return {id,name:name.decodeText().slice(0,300),visible:on.includes(id)?true:off.includes(id)?false:base==='/ON'?true:base==='/OFF'?false:null,locked:locked.includes(id)}});
 return {groups:list,editable:!reason&&list.length>0,reason:reason||(!list.length?'no-layers':null),cfg,rr,rb};
}
export async function inspectLayers(file){const {groups,editable,reason}=inspect(await load(file));return {groups,editable,reason};}
export async function executeLayers(slug,files,o={},progress=()=>{}){
 if(slug!=='pdf-layers'||files.length!==1)throw Error('Choose one PDF');const d=await load(files[0]),s=inspect(d);
 if(o.layerAction==='report'){return {bytes:new TextEncoder().encode(JSON.stringify({scope:'Default optional content configuration, not permanent content removal',groups:s.groups,editable:s.editable,reason:s.reason},null,2)),name:'pdf-layers.json',type:'application/json'}}
 if(!s.editable)throw Error('This PDF has no editable default layer configuration: '+(s.reason||'unsupported'));
 let changes;try{changes=JSON.parse(String(o.layerChanges||''))}catch{throw Error('Choose layers or provide valid JSON')}
 if(!Array.isArray(changes)||!changes.length||changes.length>256)throw Error('Choose 1–256 layer states');
 const map=new Map(s.groups.map(g=>[g.id,g.visible])),seen=new Set();for(const c of changes){if(!c||typeof c.id!=='string'||typeof c.visible!=='boolean'||seen.has(c.id)||!map.has(c.id))throw Error('Invalid or duplicate layer state');const g=s.groups.find(x=>x.id===c.id);if(g.locked&&g.visible!==c.visible)throw Error('A selected layer is locked');map.set(c.id,c.visible);seen.add(c.id)}
 for(const radio of s.rb)if(radio.filter(id=>map.get(id)).length>1)throw Error('Only one layer in each radio group can be visible');
 s.cfg.set(N('BaseState'),N('ON'));s.cfg.set(N('ON'),d.context.obj([]));s.cfg.set(N('OFF'),d.context.obj(s.rr.filter(r=>!map.get(r.toString()))));
 const bytes=await d.save({updateFieldAppearances:false});const out=inspect(await PDFDocument.load(bytes,{updateMetadata:false}));if(out.groups.length!==s.groups.length||out.groups.some(g=>map.get(g.id)!==g.visible))throw Error('Layer state readback failed');progress(1,1);
 return {bytes,name:'layer-visibility.pdf',type:'application/pdf'};
}
