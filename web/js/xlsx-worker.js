importScripts('../lib/xlsx.full.min.js');
onmessage=e=>{const m=e.data;try{
  if(m.op==='read'){const w=m.csv?XLSX.read(new TextDecoder().decode(m.buf),{type:'string',cellDates:true}):XLSX.read(m.buf,{type:'array',cellDates:true});
    postMessage({sheets:w.SheetNames.map(n=>{const s=w.Sheets[n];if(s['!ref']){const r=XLSX.utils.decode_range(s['!ref']);r.s.r=r.s.c=0;r.e.r=Math.min(r.e.r,9999);r.e.c=Math.min(r.e.c,199);s['!ref']=XLSX.utils.encode_range(r)}return{name:n,rows:s['!ref']?XLSX.utils.sheet_to_json(s,{header:1,raw:false,defval:'',dateNF:'dd.mm.yyyy'}):[]}})})}
  else if(m.op==='write'){const w=m.type==='csv'?XLSX.read(new TextDecoder().decode(m.buf),{type:'string'}):XLSX.read(m.buf,{type:'array',cellStyles:true,cellNF:true});for(const k in m.edits){const[t,r,c]=k.split('|').map(Number),s=w.Sheets[w.SheetNames[t]],a=XLSX.utils.encode_cell({r,c}),v=m.edits[k];
      if(v==='')delete s[a];else if(v[0]==='=')s[a]={t:'n',f:v.slice(1),v:0};else{const n=/^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+([.,]\d+)?$/.test(v)?Number(v.includes(',')?v.replace(/\./g,'').replace(',','.'):/^-?\d{1,3}(\.\d{3})+$/.test(v)?v.replace(/\./g,''):v):NaN;const z=s[a]?.z;s[a]=isNaN(n)?{t:'s',v}:{t:'n',v:n,...(z?{z}:{})}}
      const R=s['!ref']?XLSX.utils.decode_range(s['!ref']):{s:{r,c},e:{r,c}};R.e.r=Math.max(R.e.r,r);R.e.c=Math.max(R.e.c,c);s['!ref']=XLSX.utils.encode_range(R)}
    postMessage({out:m.type==='csv'?'\ufeff'+XLSX.utils.sheet_to_csv(w.Sheets[w.SheetNames[0]],{FS:';'}):XLSX.write(w,{type:'array',bookType:m.type})})}
  else if(m.op==='pptx'){const z=XLSX.CFB.read(new Uint8Array(m.buf),{type:'array'});const L=z.FullPaths.map((p,i)=>[p,z.FileIndex[i]]).filter(x=>/ppt\/slides\/slide\d+\.xml$/.test(x[0])).sort((a,b)=>+a[0].match(/(\d+)\.xml/)[1]-+b[0].match(/(\d+)\.xml/)[1]);
    const un=s=>s.replace(/&(lt|gt|quot|apos|amp);/g,(x,k)=>({lt:'<',gt:'>',quot:'"',apos:"'",amp:'&'}[k]));
    postMessage({slides:L.map(([,f])=>{const x=new TextDecoder().decode(new Uint8Array(f.content));return(x.match(/<a:p>.*?<\/a:p>|<a:p .*?<\/a:p>/gs)||[]).map(p=>un((p.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(t=>t.slice(5,-6)).join(''))).filter(t=>t.trim())})})}
}catch(x){postMessage({err:String(x&&x.message||x)})}};
