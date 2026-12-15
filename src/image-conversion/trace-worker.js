/* Local ImageTracerJS worker. */
importScripts('./imagetracer-1.2.6.js');
self.onmessage=e=>{
 try{
  const {image,colors,detail,width,height}=e.data;
  if(image.width*image.height>1000000||![4,8,16,32,64].includes(colors)||!width||!height)throw Error('limit');
  const opt={low:{ltres:3,qtres:3,pathomit:16},medium:{ltres:1,qtres:1,pathomit:4},high:{ltres:.35,qtres:.35,pathomit:0}}[detail];
  const svg=ImageTracer.imagedataToSVG(image,{...opt,numberofcolors:colors,colorsampling:2,colorquantcycles:3,mincolorratio:0,strokewidth:0,roundcoords:2,viewbox:true,desc:false,layering:0});
  if(typeof svg!=='string'||svg.length>12000000||!/^<svg\b/.test(svg)||/<(?:image|script|foreignObject)\b|\b(?:href|onload)=/i.test(svg))throw Error('outputLimit');
  const out=svg.replace(/<svg\b([^>]*)>/,(_,attrs)=>'<svg'+attrs.replace(/\s(?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+height+'">');
  self.postMessage({ok:true,svg:out});
 }catch(e){self.postMessage({ok:false,code:['limit','outputLimit'].includes(e.message)?e.message:'failed'})}
};
