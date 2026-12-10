// Independent PDF privacy cleanup; returns only a rebuilt, checked file.
import * as L from './vendor/pdf-lib.esm.min.js';
import * as q from './vendor/qpdf/index.js';
const {PDFDocument,PDFName,PDFRef,PDFDict,PDFArray,PDFRawStream}=L;
const K=x=>PDFName.of(x);
const name=(d,k)=>d.get(K(k))?.toString();
const flags=['flattenForms','metadata','annotations','javascript','attachments','links','structure','markinfo'];
function deref(d,v){return v instanceof PDFRef?d.context.lookup(v):v}
function inspectTree(d,visitor){
 const refs=new Set(),objects=new Set();let count=0;
 const walk=(raw,depth=0)=>{
  if(depth>200||++count>500000)throw Error('PDF object graph limit exceeded');
  if(raw instanceof PDFRef){const id=raw.toString();if(refs.has(id))return;refs.add(id)}
  let obj=deref(d,raw);if(!obj||objects.has(obj))return;objects.add(obj);
  if(obj instanceof PDFRawStream)obj=obj.dict;
  if(obj instanceof PDFDict){visitor(obj);for(const [,v] of obj.entries())walk(v,depth+1)}
  else if(obj instanceof PDFArray)for(let i=0;i<obj.size();i++)walk(obj.get(i),depth+1);
 };
 walk(d.catalog);
 if(d.context.trailerInfo.Info)walk(d.context.trailerInfo.Info);
}
export function features(d){
 const f={metadata:!!d.context.trailerInfo.Info,annotations:false,javascript:false,attachments:false,links:false,structure:false,markinfo:false,layers:false,forms:false,signatures:false,thumbnails:false,fonts:false};
 inspectTree(d,obj=>{
  const type=name(obj,'Type'),sub=name(obj,'Subtype'),action=name(obj,'S');
  if(obj.has(K('Metadata'))||obj.has(K('PieceInfo')))f.metadata=true;
  if(type==='/Annot'||sub==='/Widget'||obj.has(K('Annots')))f.annotations=true;
  if(action==='/JavaScript'||obj.has(K('JavaScript'))||obj.has(K('JS')))f.javascript=true;
  if(type==='/EmbeddedFile'||sub==='/FileAttachment'||obj.has(K('EmbeddedFiles'))||obj.has(K('EF'))||obj.has(K('AF')))f.attachments=true;
  if(sub==='/Link'||['/URI','/GoToR','/Launch','/SubmitForm','/ImportData','/GoToE'].includes(action))f.links=true;
  if(obj.has(K('StructTreeRoot'))||obj.has(K('StructParent'))||obj.has(K('StructParents'))||obj.has(K('ParentTree'))||obj.has(K('ActualText'))||obj.has(K('Alt')))f.structure=true;
  if(obj.has(K('MarkInfo')))f.markinfo=true;
  if(type==='/OCG'||type==='/OCMD'||obj.has(K('OCProperties'))||obj.has(K('OC')))f.layers=true;
  if(obj.has(K('AcroForm'))||sub==='/Widget'||obj.has(K('XFA')))f.forms=true;
  if(type==='/Sig'||name(obj,'FT')==='/Sig'||obj.has(K('ByteRange')))f.signatures=true;
  if(obj.has(K('Thumb')))f.thumbnails=true;
  if(type==='/Font')f.fonts=true;
 });return f;
}
function selected(options){const enabled={};for(const f of flags)enabled[f]=options[f]===true||options[f]==='yes'||options[f]==='on';if(!Object.values(enabled).some(Boolean))throw Error('Choose at least one cleanup option');return enabled}
function cleanup(d,o){
 const initial=features(d);
 if(initial.signatures)throw Error('Signed PDF: preserve the signed original; cleanup is not supported');
 if(o.flattenForms&&d.catalog.has(K('AcroForm'))){
  const formDict=d.catalog.lookupMaybe(K('AcroForm'),PDFDict);
  if(formDict?.has(K('XFA')))throw Error('XFA form flattening is not supported');
  const form=d.getForm();form.flatten({updateFieldAppearances:true});
  if(form.getFields().length)throw Error('Form flattening failed');
  d.catalog.delete(K('AcroForm'));
 }
 if(o.annotations&&features(d).forms)throw Error('Flatten forms first to remove all annotations');
 if(o.metadata){d.context.trailerInfo.Info=undefined}
 const refs=new Set(),objs=new Set();let count=0;
 const isDrop=obj=>{
  if(!(obj instanceof PDFDict))return false;
  const type=name(obj,'Type'),sub=name(obj,'Subtype'),s=name(obj,'S');
  return (o.javascript&&s==='/JavaScript')||(o.attachments&&(type==='/Filespec'||type==='/EmbeddedFile'||sub==='/FileAttachment'||obj.has(K('EF'))))||(o.links&&(sub==='/Link'||['/URI','/GoToR','/Launch','/SubmitForm','/ImportData','/GoToE'].includes(s)))||(o.annotations&&(type==='/Annot'||sub==='/Widget'));
 };
 const walk=(raw,depth=0)=>{
  if(depth>200||++count>500000)throw Error('PDF object graph limit exceeded');
  let obj=deref(d,raw);
  if(!obj)return false;
  if(obj instanceof PDFRawStream)obj=obj.dict;
  if(isDrop(obj))return true;
  if(raw instanceof PDFRef){const id=raw.toString();if(refs.has(id))return false;refs.add(id)}
  if(objs.has(obj))return false;objs.add(obj);
  if(obj instanceof PDFDict){
   const remove=[];
   if(o.metadata)remove.push('Metadata','PieceInfo','LastModified','Thumb');
   if(o.annotations)remove.push('Annots');
   if(o.javascript)remove.push('JavaScript','JS');
   if(o.attachments)remove.push('EmbeddedFiles','AF','EF','RF');
   if(o.links)remove.push('URI');
   if(o.structure)remove.push('StructTreeRoot','StructParent','StructParents','ParentTree','ParentTreeNextKey','ActualText','Alt');
   if(o.markinfo)remove.push('MarkInfo');
   for(const k of remove)obj.delete(K(k));
   // Additional-action dictionaries and action chains are traversed, never executed.
   for(const [k,v] of obj.entries())if(walk(v,depth+1))obj.delete(k);
  }else if(obj instanceof PDFArray){
   for(let i=obj.size()-1;i>=0;i--)if(walk(obj.get(i),depth+1))obj.remove(i);
  }
  return false;
 };
 walk(d.catalog);
 if(d.context.trailerInfo.Info)walk(d.context.trailerInfo.Info);
 return initial;
}
export async function sanitizePdf(bytes,options={}){
 if(!(bytes instanceof Uint8Array)||bytes.length<5||bytes.length>50*1024*1024)throw Error('Choose a PDF up to 50 MB');
 const o=selected(options),d=await PDFDocument.load(bytes,{updateMetadata:false});
 const n=d.getPageCount();if(n<1||n>300)throw Error('Page limit exceeded');
 cleanup(d,o);
 const rewritten=await d.save({useObjectStreams:false,updateFieldAppearances:false,addDefaultPage:false});
 const r=await q.optimize(rewritten,{removeUnreferenced:true,compressStreams:true});
 await q.check(r.bytes);
 const check=await PDFDocument.load(r.bytes,{updateMetadata:false});if(check.getPageCount()!==n)throw Error('Page count changed');
 const left=features(check);
 for(const f of flags){const k=f==='flattenForms'?'forms':f;if(o[f]&&left[k])throw Error('Cleanup verification failed: '+k)}
 if(o.metadata&&left.thumbnails)throw Error('Thumbnail cleanup failed');
 return {bytes:r.bytes,features:left};
}
