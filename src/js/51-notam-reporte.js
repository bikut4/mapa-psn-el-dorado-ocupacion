/* ===================== v137: REPORTE DIARIO DE NOTAM (página notam/) =====================
   Descarga la lista con el formato del reporte que entrega el usuario: tabla NOTAM / DESCRIPCIÓN en amarillo,
   filas alternadas en azul claro y al pie la fecha y hora de la lista usada (no la de la descarga).
   Excel, PDF e imagen se arman aquí mismo, sin bibliotecas: funcionan sin internet. */
if(PAGINA==='notam')(function(){
  const N=window.__notam,AMA='FFFF00',AZU='DCE6F1',DIA=86400;
  /* ---------- contenido ---------- */
  /* fecha real de la lista: la consulta guardada que se está viendo, la lista completa cargada o la incluida */
  function sello(){const s=NOTAM.estado(),t=NOTAM.viendo||(s.mio&&s.mio.modo==='solo'?s.mio.ts:Date.parse(s.emb.act)/1000);
    const d=new Date((t-5*3600)*1000).toISOString();return`${d.slice(8,10)}-${d.slice(5,7)}-${d.slice(0,4)} ${d.slice(11,16)} HL.`;}
  /* todos los que no han vencido al comenzar el día elegido, también los que empiezan después */
  function filas(){
    return NOTAM.todos().filter(n=>n.fin>N.ST.dia).sort((a,b)=>a.num.localeCompare(b.num)).map(n=>{
      const f=[n.b,n.c,n.d].filter(Boolean).join(' ');
      return[n.num[0]+' '+n.num.slice(1,5),f+(/PERM/.test(n.c)?'\n':' ')+n.texto];});
  }
  const PIE=()=>'ULTIMA ACTUALIZACION  '+sello(),nombre=x=>`reporte-notam-skbo-${N.diaIso(N.ST.dia)}.${x}`;
  function parte(t,mide,max){const o=[];for(const p of t.split('\n')){let l='';for(const w of p.split(' ')){const x=l?l+' '+w:w;if(l&&mide(x)>max){o.push(l);l=w;}else l=x;}o.push(l);}return o;}
  const u8=s=>new TextEncoder().encode(s);

  /* ---------- Excel: un .xlsx es un zip con varios XML; aquí va sin comprimir ---------- */
  const TCRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
  const crc=b=>{let c=~0;for(const x of b)c=TCRC[(c^x)&255]^(c>>>8);return(~c)>>>0;};
  function zip(A){
    const o=[],cd=[];let pos=0;const num=(v,n)=>Array.from({length:n},(_,i)=>(v>>>(8*i))&255),pon=b=>{o.push(b);pos+=b.length;};
    for(const [n,t] of A){const nb=u8(n),d=u8(t),cab=[...num(20,2),...num(0x800,2),0,0,0,0,...num(0x5A21,2),...num(crc(d),4),...num(d.length,4),...num(d.length,4),...num(nb.length,2),0,0];
      cd.push([cab,nb,pos]);pon(new Uint8Array([80,75,3,4,...cab]));pon(nb);pon(d);}
    const ini=pos;for(const [cab,nb,p] of cd){pon(new Uint8Array([80,75,1,2,20,0,...cab,0,0,0,0,0,0,0,0,0,0,...num(p,4)]));pon(nb);}
    pon(new Uint8Array([80,75,5,6,0,0,0,0,...num(cd.length,2),...num(cd.length,2),...num(pos-ini,4),...num(ini,4),0,0]));
    return new Blob(o,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  const xm=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
  function excel(){
    const F=filas(),fin=F.length+2,c=(r,s,t)=>`<c r="${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xm(t)}</t></is></c>`,H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='http://schemas.openxmlformats.org/';
    const alto=t=>parte(t,x=>ancho(x,0,11),680).length*15+3; /* la columna B mide unos 680 puntos */
    const hoja=H+`<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="17" customWidth="1"/><col min="2" max="2" width="125" customWidth="1"/></cols><sheetData>`
      +`<row r="1" ht="20" customHeight="1">${c('A1',1,'NOTAM')}${c('B1',1,'DESCRIPCIÓN')}</row>`
      +F.map(([n,t],i)=>`<row r="${i+2}" ht="${Math.min(409,alto(t))}" customHeight="1">${c('A'+(i+2),1,n)}${c('B'+(i+2),i%2?2:3,t)}</row>`).join('')
      +`<row r="${fin}" ht="20" customHeight="1"><c r="A${fin}" s="1"/>${c('B'+fin,1,PIE())}</row></sheetData><autoFilter ref="A1:B${fin-1}"/><pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    const fu=b=>`<font>${b?'<b/>':''}<sz val="${b?12:11}"/><color rgb="FF000000"/><name val="Arial"/></font>`,re=x=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${x}"/></patternFill></fill>`,la=['left','right','top','bottom'].map(k=>`<${k} style="thin"><color rgb="FF000000"/></${k}>`).join('');
    const xf=(f,r,h)=>`<xf numFmtId="0" fontId="${f}" fillId="${r}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${h}" vertical="center" wrapText="1"/></xf>`;
    const est=H+`<styleSheet xmlns="${NS}spreadsheetml/2006/main"><fonts count="2">${fu(0)}${fu(1)}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${re(AMA)}${re(AZU)}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${la}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1,2,'center')}${xf(0,0,'left')}${xf(0,3,'left')}</cellXfs></styleSheet>`;
    const RT='application/vnd.openxmlformats-',OR=NS+'officeDocument/2006/relationships';
    return zip([
      ['[Content_Types].xml',H+`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="${RT}package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${RT}officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${RT}officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${RT}officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels',H+`<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${OR}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml',H+`<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${OR}"><sheets><sheet name="NOTAM" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">NOTAM!$A$1:$B$${fin-1}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">NOTAM!$1:$1</definedName></definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${OR}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OR}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml',est],['xl/worksheets/sheet1.xml',hoja]]);
  }

  /* ---------- PDF con letra Helvetica (la trae todo lector); anchos por letra desde el espacio ---------- */
  const AN=['278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584','278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584'].map(x=>x.split(',').map(Number));
  const ancho=(t,b,s)=>{let w=0;for(const c of t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')){const k=AN[b][c.charCodeAt(0)-32];w+=k===undefined?600:k;}return w*s/1000;};
  function pdf(){
    const W=792,Hh=612,M=26,C1=84,s=9.5,il=12.4,X2=M+C1,A2=W-2*M-C1,F=filas(),pags=[];let o,y;
    const col=h=>[0,2,4].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
    const lt=t=>'('+t.replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\xff]/g,'?').replace(/[\\()]/g,'\\$&')+')';
    const caja=(x,yy,w,h,f)=>{o+=`${col(f)} rg 0 0 0 RG .6 w ${x} ${(yy-h).toFixed(2)} ${w} ${h.toFixed(2)} re B\n`;};
    const txt=(t,x,yy,b,z)=>{o+=`BT 0 g /F${b+1} ${z} Tf ${x.toFixed(2)} ${yy.toFixed(2)} Td ${lt(t)} Tj ET\n`;};
    const cen=(t,x,w,yy,z)=>txt(t,x+(w-ancho(t,1,z))/2,yy,1,z);
    const pagina=()=>{o='';pags.push(null);y=Hh-M;caja(M,y,C1,17,AMA);caja(X2,y,A2,17,AMA);cen('NOTAM',M,C1,y-12.4,10.5);cen('DESCRIPCIÓN',X2,A2,y-12.4,10.5);y-=17;};
    const cierra=()=>{pags[pags.length-1]=o;};
    pagina();
    F.forEach(([n,t],i)=>{let l=parte(t,x=>ancho(x,0,s),A2-8);const tope=Hh-2*M-17-20;
      /* si no cabe pasa a otra hoja; si es más alto que una hoja se parte */
      while(l.length){let cabe=Math.floor((y-M-20-5)/il);if(cabe<l.length&&l.length*il+5<=tope){cierra();pagina();cabe=l.length;}else if(cabe<1){cierra();pagina();cabe=Math.floor((y-M-20-5)/il);}
        const q=l.splice(0,cabe),h=q.length*il+5;caja(M,y,C1,h,AMA);caja(X2,y,A2,h,i%2?'FFFFFF':AZU);cen(n,M,C1,y-h/2-3.6,10.5);q.forEach((r,k)=>txt(r,X2+4,y-il*(k+1)+.6,0,s));y-=h;}});
    caja(M,y,C1,17,AMA);caja(X2,y,A2,17,AMA);cen(PIE(),X2,A2,y-12.4,10.5);cierra();
    const n=pags.length,ob=['<</Type/Catalog/Pages 2 0 R>>',`<</Type/Pages/Count ${n}/Kids[${pags.map((_,i)=>5+2*i+' 0 R').join(' ')}]>>`,...['Helvetica','Helvetica-Bold'].map(f=>`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`)];
    pags.forEach((c,i)=>ob.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${Hh}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${6+2*i} 0 R>>`,`<</Length ${c.length}>>stream\n${c}endstream`));
    let d='%PDF-1.4\n';const pos=ob.map((x,i)=>{const p=d.length;d+=`${i+1} 0 obj\n${x}\nendobj\n`;return p;}),xr=d.length;
    d+=`xref\n0 ${ob.length+1}\n0000000000 65535 f \n${pos.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer<</Size ${ob.length+1}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`;
    return new Blob([Uint8Array.from(d,c=>c.charCodeAt(0)&255)],{type:'application/pdf'});
  }

  /* ---------- imagen, para mandarla por el celular ---------- */
  function imagen(){
    const W=1440,C1=164,z=23,il=31,cv=document.createElement('canvas'),g=cv.getContext('2d'),fr=`${z}px Arial, Helvetica, sans-serif`,fb='bold '+fr;
    g.font=fr;const F=filas().map(([n,t])=>[n,parte(t,x=>g.measureText(x).width,W-C1-12)]);
    cv.width=W;cv.height=F.reduce((a,f)=>a+f[1].length*il,0)+2*il+1;
    const caja=(x,y,w,h,c)=>{g.fillStyle='#'+c;g.fillRect(x,y,w,h);g.strokeStyle='#000';g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1+(x?0:1),h);};
    const cen=(t,x,w,y,h)=>{g.font=fb;g.fillStyle='#000';g.textAlign='center';g.fillText(t,x+w/2,y+h/2+1);g.textAlign='left';};
    g.textBaseline='middle';let y=0;const borde=(a,b)=>{caja(0,y,C1,il,AMA);caja(C1,y,W-C1,il,AMA);cen(a,0,C1,y,il);cen(b,C1,W-C1,y,il);y+=il;};
    borde('NOTAM','DESCRIPCIÓN');
    F.forEach(([n,l],i)=>{const h=l.length*il;caja(0,y,C1,h,AMA);caja(C1,y,W-C1,h,i%2?'FFFFFF':AZU);cen(n,0,C1,y,h);g.font=fr;g.fillStyle='#000';l.forEach((t,k)=>g.fillText(t,C1+5,y+il*k+il/2+1));y+=h;});
    borde('',PIE());
    return new Promise((si,no)=>cv.toBlob(b=>b?si(b):no(Error('imagen')),'image/png'));
  }

  /* ---------- entregar ---------- */
  function baja(b,n){const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  async function reporte(q){
    if(!filas().length){toast('No hay NOTAM para el reporte de ese día.',true);return;}
    try{
      if(q==='env'){const f=new File([await imagen()],nombre('png'),{type:'image/png'});await navigator.share({files:[f],title:'Reporte diario de NOTAM'});return;}
      baja(q==='xlsx'?excel():q==='pdf'?pdf():await imagen(),nombre(q));toast('Reporte descargado. Lista del '+sello());
    }catch(e){if(e.name!=='AbortError')toast('No se pudo crear el reporte.',true);}
  }
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rep]');if(b)reporte(b.dataset.rep);});
  try{$('ntEnv').hidden=!(navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.png',{type:'image/png'})]}));}catch(e){}
  Object.assign(N,{rep:{filas,sello,excel,pdf,imagen}});
})();
