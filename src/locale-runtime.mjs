import packs from './locale-data.mjs';

export function translate(lang,en,cn,tw=cn){
 if(lang==='zh-TW')return tw;
 if(lang==='zh')return cn;
 if(lang==='en')return en;
 const value=packs[lang]?.[en];
 if(typeof value!=='string'||!value.trim())
  throw Error('Missing locale string: '+lang+' / '+en);
 return value;
}
