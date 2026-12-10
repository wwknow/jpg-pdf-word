export async function removeRestrictions(q,bytes,password){
 if(typeof password!=='string'||!password||new TextEncoder().encode(password).length>127)throw Error('Owner password required');
 const inspect=await q.run(['--password='+password,'--json','--json-key=encrypt','--json-key=pages','input.pdf'],{'input.pdf':bytes});
 if(inspect.exitCode!==0)throw Error('Password verification failed');
 const info=JSON.parse(inspect.stdout);
 if(info.encrypt?.encrypted!==true||info.encrypt?.ownerpasswordmatched!==true)throw Error('A valid owner password is required for this encrypted PDF');
 const output=await q.decrypt(bytes,password);
 const after=await q.inspect(output.bytes);
 if(after.encrypted||after.pageCount!==info.pages.length)throw Error('Output verification failed');
 await q.check(output.bytes);
 return output;
}
