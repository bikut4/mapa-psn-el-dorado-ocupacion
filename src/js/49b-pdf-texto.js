/* ===================== v165: LECTOR DE PDF =====================
   Estaba dentro de 50-notam.js.  Lo usan la página de NOTAM, el botón «Cargar archivos» (54-cargar.js) y el
   robot diario (tools/notam_robot.mjs). */
var PDFTXT=(function(){
  /* ---------- PDF a texto, sin bibliotecas: abre los bloques comprimidos y usa la tabla de letras de cada fuente ---------- */
  async function infla(b){const r=new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate')));return new Uint8Array(await r.arrayBuffer());}
  const lat=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return s;};
  function a85(b){const o=[];let g=[];const mete=(g,n)=>{let v=0;for(const x of g)v=v*85+x;for(let k=0;k<n;k++)o.push(Math.floor(v/256**(3-k))&255);};
    for(const c of b){if(c===126)break;if(c<=32)continue;if(c===122&&!g.length){o.push(0,0,0,0);continue;}g.push(c-33);if(g.length===5){mete(g,4);g=[];}}
    if(g.length>1){const n=g.length-1;while(g.length<5)g.push(84);mete(g,n);}return new Uint8Array(o);}
  async function pdfTexto(buf){
    const B=new Uint8Array(buf),s=lat(B),O={},F={};if(!s.slice(0,1024).includes('%PDF'))throw Error('no es un PDF');
    if(/\/Encrypt\s+\d+ \d+ R/.test(s))throw Error('el PDF está protegido');
    const re=/(?:^|[\s>])(\d+)\s+\d+\s+obj\b/g;let m;const ap=[];
    while((m=re.exec(s))){
      const i=re.lastIndex,fin=s.indexOf('endobj',i),st=s.indexOf('stream',i);
      if(st>0&&(fin<0||st<fin)&&/>>\s*$/.test(s.slice(i,st))){
        const dic=s.slice(i,st);let a=st+6;if(s[a]==='\r')a++;if(s[a]==='\n')a++;
        const ln=/\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dic);let z=ln?a+ +ln[1]:-1;if(z<0||!/^\s*endstream/.test(s.slice(z,z+14)))z=s.indexOf('endstream',a);
        O[m[1]]=dic;ap.push([m[1],dic,a,z]);re.lastIndex=z>0?z:i;
      }else{O[m[1]]=s.slice(i,fin<0?s.length:fin);if(fin>0)re.lastIndex=fin;}
    }
    const abre1=async(dic,a,z)=>{let d=B.subarray(a,z);if(/\/ASCII85Decode|\/A85\b/.test(dic))d=a85(d);if(/\/FlateDecode|\/Fl\b/.test(dic)){try{d=await infla(d);}catch(e){let f=d.length;while(f&&(d[f-1]===10||d[f-1]===13))f--;try{d=await infla(d.subarray(0,f));}catch(e2){return'';}}}else if(/\/(LZW|RunLength|ASCIIHex|DCT|Crypt)/.test(dic))return'';return lat(d);};
    for(const [id,dic,a,z] of ap){if(/\/Subtype\s*\/Image|\/FontFile|\/Length1\b/.test(dic))continue;
      if(/\/Type\s*\/ObjStm/.test(dic)){const t=await abre1(dic,a,z),n=+(/\/N\s+(\d+)/.exec(dic)||[])[1],f=+(/\/First\s+(\d+)/.exec(dic)||[])[1],c=t.slice(0,f).trim().split(/\s+/).map(Number);
        for(let k=0;k<n;k++)O[c[2*k]]=t.slice(f+c[2*k+1],k+1<n?f+c[2*k+3]:t.length);}
      else F[id]=()=>abre1(dic,a,z);}
    const ref=(d,k)=>{const x=new RegExp('/'+k+'\\s+(\\d+)\\s+\\d+\\s+R').exec(d||'');return x?x[1]:null;};
    /* contenido de «/k << … >>» o de lo que apunta */
    const sub=(d,k)=>{const r=ref(d,k);if(r)return O[r]||'';const i=(d||'').search(new RegExp('/'+k+'\\s*<<'));if(i<0)return'';let j=d.indexOf('<<',i),n=0,p=j;for(;p<d.length;p++){if(d[p]==='<'&&d[p+1]==='<'){n++;p++;}else if(d[p]==='>'&&d[p+1]==='>'){n--;p++;if(!n)break;}}return d.slice(j,p+1);};
    const hx=h=>{let o='';for(let i=0;i+3<h.length;i+=4)o+=String.fromCharCode(parseInt(h.slice(i,i+4),16));return o;};
    const CM={};
    async function fuente(id){if(CM[id])return CM[id];const d=O[id]||'',o={dos:/\/Type0/.test(d),m:null,w:null,dw:null};
      /* anchos de letra: sin ellos no se sabe si un salto en el renglón es un espacio */
      const arr=(q,k)=>{const r=ref(q,k),t=r?O[r]||'':q.slice(Math.max(0,q.search(new RegExp('/'+k+'\\s*\\['))));let i=t.indexOf('['),n=0,p=i;if(i<0)return'';for(;p<t.length;p++){if(t[p]==='[')n++;else if(t[p]===']'&&!--n)break;}return t.slice(i+1,p);};
      if(o.dos){const h=/\/DescendantFonts\s*(?:\[\s*)?(\d+)\s+\d+\s+R/.exec(d);let q=h?O[h[1]]||'':'';if(/^\s*\[/.test(q)){const z=/(\d+)\s+\d+\s+R/.exec(q);q=z?O[z[1]]||'':'';}
        o.w={};o.dw=+((/\/DW\s+([\d.]+)/.exec(q)||[])[1]||1000);
        for(const x of (/\/W\s*(\[|\d+\s+\d+\s+R)/.test(q)?arr(q,'W'):'').matchAll(/(\d+)\s*(?:\[([^\]]*)\]|(\d+)\s+([\d.]+))/g)){if(x[2]!==undefined)x[2].trim().split(/\s+/).forEach((v,k)=>{o.w[+x[1]+k]=+v;});else for(let k=+x[1];k<=Math.min(+x[3],+x[1]+65535);k++)o.w[k]=+x[4];}
      }else{const f=+((/\/FirstChar\s+(\d+)/.exec(d)||[])[1]||0),l=/\/Widths/.test(d)?arr(d,'Widths').trim().split(/\s+/):[];if(l.length>1){o.w={};l.forEach((v,k)=>{o.w[f+k]=+v;});o.dw=500;}}const tu=ref(d,'ToUnicode');
      if(tu&&F[tu]){const t=await F[tu]();o.m={};
        const cs=/begincodespacerange\s*<([0-9a-f]+)>/i.exec(t);if(cs)o.dos=cs[1].length>2;
        for(const b of t.match(/beginbfchar[\s\S]*?endbfchar/g)||[])for(const x of b.matchAll(/<([0-9a-f]+)>\s*<([0-9a-f\s]+)>/gi))o.m[parseInt(x[1],16)]=hx(x[2].replace(/\s/g,''));
        for(const b of t.match(/beginbfrange[\s\S]*?endbfrange/g)||[])for(const x of b.matchAll(/<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(?:<([0-9a-f]+)>|\[([^\]]*)\])/gi)){const a=parseInt(x[1],16),z=Math.min(parseInt(x[2],16),a+65535);
          if(x[3]){const u=hx(x[3]),c=u.charCodeAt(u.length-1);for(let k=a;k<=z;k++)o.m[k]=u.slice(0,-1)+String.fromCharCode(c+k-a);}else (x[4].match(/<[^>]*>/g)||[]).forEach((q,k)=>{o.m[a+k]=hx(q.slice(1,-1));});}}
      return CM[id]=o;}
    const pag=[],vis=new Set(),baja=(id,her)=>{if(vis.has(id))return;vis.add(id);const d=O[id]||'';const rs=/\/Resources/.test(d)?sub(d,'Resources'):her;
      if(/\/Kids\s*\[/.test(d))for(const x of /\/Kids\s*\[([^\]]*)\]/.exec(d)[1].matchAll(/(\d+)\s+\d+\s+R/g))baja(x[1],rs);else if(/\/Type\s*\/Page\b/.test(d))pag.push([d,rs]);};
    for(const k in O)if(/\/Type\s*\/Catalog/.test(O[k])){const p=ref(O[k],'Pages');if(p)baja(p,'');}
    if(!pag.length)for(const k in O)if(/\/Type\s*\/Page\b(?!s)/.test(O[k]))pag.push([O[k],sub(O[k],'Resources')]);
    const ES={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'};let out='';
    for(const [d,rs] of pag){
      const fs={};for(const x of sub(rs,'Font').matchAll(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g))fs[x[1]]=x[2];
      const cn=/\/Contents\s*\[([^\]]*)\]/.exec(d),ids=cn?[...cn[1].matchAll(/(\d+)\s+\d+\s+R/g)].map(x=>x[1]):[ref(d,'Contents')];
      let c='';for(const i of ids)if(F[i])c+=await F[i]()+'\n';
      const tk=/\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[0-9a-fA-F\s]*>|\/[^\s\/<>\[\]()]+|\[|\]|[-+]?\d*\.?\d+|[A-Za-z'"*]+/g;
      let pila=[],fu={dos:false,m:null,w:null},x=0,y=0,yl=0,pen=0,esc1=1,tam=1,q,arr=null;
      const dec=t=>{let b=[];if(t[0]==='<'){const h=t.slice(1,-1).replace(/\s/g,'');for(let i=0;i<h.length;i+=2)b.push(parseInt(h.slice(i,i+2).padEnd(2,'0'),16));}
        else{const u=t.slice(1,-1);for(let i=0;i<u.length;i++){if(u[i]!=='\\'){b.push(u.charCodeAt(i)&255);continue;}const o=/^[0-7]{1,3}/.exec(u.slice(i+1,i+4));if(o){b.push(parseInt(o[0],8)&255);i+=o[0].length;}else{i++;if(u[i]==='\n')continue;if(u[i]==='\r'){if(u[i+1]==='\n')i++;continue;}b.push((ES[u[i]]||u[i]||'').charCodeAt(0));}}}
        const av=k=>{pen+=(fu.w?fu.w[k]!==undefined?fu.w[k]:fu.dw:500)/1000*tam*esc1;};
        let r='';if(fu.dos)for(let i=0;i+1<b.length;i+=2){const k=b[i]*256+b[i+1];av(k);r+=fu.m?(fu.m[k]||''):String.fromCharCode(k);}else for(const k of b){av(k);r+=fu.m&&fu.m[k]!==undefined?fu.m[k]:String.fromCharCode(k);}return r;};
      const sal=()=>{const s1=tam*esc1,sig=Math.abs(y-yl)>s1*.3;if(out&&!/\s$/.test(out)){if(sig)out+='\n';else if(!fu.w||x-pen>s1*.16||x-pen<-s1*2)out+=' ';}yl=y;pen=x;};
      while((q=tk.exec(c))){const t=q[0],a=t[0];
        if(t==='['){arr=[];continue;}if(t===']'){pila.push(arr||[]);arr=null;continue;}
        if(a==='('||a==='<'||a==='/'||/[-+\d.]/.test(a)){(arr||pila).push(t);continue;}
        const N=k=>+pila[pila.length-k]||0;
        if(t==='Tf'){const k=fs[String(pila[pila.length-2]||'').slice(1)];if(k)fu=await fuente(k);tam=Math.abs(N(1))||1;}
        else if(t==='Td'||t==='TD'){x+=N(2)*esc1;y+=N(1)*esc1;sal();}
        else if(t==='Tm'){esc1=Math.hypot(N(6),N(5))||1;x=N(2);y=N(1);sal();}
        else if(t==='T*'){y-=tam*esc1*1.2;sal();}
        else if(t==='BT'){x=0;y=0;esc1=1;}
        else if(t==='Tj')out+=dec(String(pila.pop()||'()'));
        else if(t==="'"||t==='"'){y-=tam*esc1*1.2;sal();out+=dec(String(pila.pop()||'()'));}
        else if(t==='TJ')for(const e of pila.pop()||[])out+=e[0]==='('||e[0]==='<'?dec(e):(pen-=+e/1000*tam*esc1,+e<-180?' ':'');
        pila=[];}
      out+='\n';
    }
    return out;
  }
  return{lat,pdfTexto};
})();
