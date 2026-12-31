/* ===================== v137: REPORTE DIARIO DE NOTAM (página notam/) =====================
   Descarga la lista con el formato del reporte que entrega el usuario: tabla NOTAM / DESCRIPCIÓN en amarillo,
   filas alternadas en azul claro y al pie la fecha y hora de la lista usada (no la de la descarga).
   v139: segundo formato, «detallado» (detalle*), con encabezado, resumen y los NOTAM por grupos y en palabras sencillas.
   Los dos llevan tres fechas: el día del informe, cuándo se generó y la última actualización de la lista.
   Excel, PDF e imagen se arman aquí mismo, sin bibliotecas: funcionan sin internet. */
if(PAGINA==='notam')(function(){
  const N=window.__notam,AMA='FFFF00',AZU='DCE6F1',DIA=86400;
  /* ---------- contenido ---------- */
  const fh=t=>{const d=new Date((t-5*3600)*1000).toISOString();return`${d.slice(8,10)}-${d.slice(5,7)}-${d.slice(0,4)} ${d.slice(11,16)}`;};
  const dia=()=>fh(N.ST.dia).slice(0,10),ahora=()=>fh(Date.now()/1000)+' HL';
  /* fecha real de la lista: la consulta guardada que se está viendo, la lista completa cargada o la incluida */
  function sello(){const t=selloT();
    return fh(t)+' HL.';}
  function selloT(){const s=NOTAM.estado();return NOTAM.viendo||(s.mio&&s.mio.modo==='solo'?s.mio.act||s.mio.ts:Date.parse(s.emb.act)/1000);}
  /* todos los que no han vencido al comenzar el día elegido, también los que empiezan después */
  const vivos=()=>NOTAM.todos().filter(n=>n.fin>N.ST.dia).sort((a,b)=>a.num.localeCompare(b.num));
  function filas(){
    return vivos().map(n=>{
      const f=[n.b,n.c,n.d].filter(Boolean).join(' ');
      return[n.num[0]+' '+n.num.slice(1,5),f+(/PERM/.test(n.c)?'\n':' ')+n.texto];});
  }
  const PIE=()=>'ULTIMA ACTUALIZACION  '+sello(),PIE2=()=>`INFORME DEL DIA ${dia()}   ·   GENERADO ${ahora()}`,nombre=(x,m)=>`reporte-notam-skbo-${N.diaIso(N.ST.dia)}-${m}.${x}`;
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
  /* hoja: {cols:[ancho…],filas:[{h,c:[[texto,estilo]…]}],une:[…],fija,filtro,titulo}; estilo: {b,z,c,f,h,sin} (negrilla, tamaño, color, fondo, alineación, sin borde) */
  function libro(...HO){ /* v144: una o varias hojas; cada una puede traer su nombre */
    const NS='http://schemas.openxmlformats.org/',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',RT='application/vnd.openxmlformats-',OR=NS+'officeDocument/2006/relationships';
    const fu=[],bo=['<border><left/><right/><top/><bottom/><diagonal/></border>'],re=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],xf=[],de=(l,x)=>{let i=l.indexOf(x);if(i<0)i=l.push(x)-1;return i;};
    const est=(e,bi)=>de(xf,`<xf numFmtId="0" fontId="${de(fu,`<font>${e.b?'<b/>':''}<sz val="${e.z||11}"/><color rgb="FF${e.c||'000000'}"/><name val="Arial"/></font>`)}" fillId="${e.f?de(re,`<fill><patternFill patternType="solid"><fgColor rgb="FF${e.f}"/></patternFill></fill>`):0}" borderId="${e.sin?0:bi}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${e.h||'left'}" vertical="${e.v||'center'}" wrapText="1"/></xf>`);
    est({sin:1},0);const L=i=>String.fromCharCode(65+i);
    const hojas=HO.map(ho=>{
    const la=['left','right','top','bottom'].map(k=>`<${k} style="thin"><color rgb="FF${ho.linea||'000000'}"/></${k}>`).join(''),bi=de(bo,`<border>${la}<diagonal/></border>`);
    const filas=ho.filas.map((f,i)=>`<row r="${i+1}" ht="${Math.min(409,f.h).toFixed(1)}" customHeight="1">${f.c.map((x,k)=>x?`<c r="${L(k)}${i+1}" s="${est(x[1],bi)}"${x[0]?` t="inlineStr"><is><t xml:space="preserve">${xm(x[0])}</t></is></c>`:'/>'}`:'').join('')}</row>`).join('');
    const uf=ho.fija;
    return H+`<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${uf}" topLeftCell="A${uf+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${ho.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${filas}</sheetData>${ho.filtro?`<autoFilter ref="${ho.filtro}"/>`:''}${(ho.une||[]).length?`<mergeCells count="${ho.une.length}">${ho.une.map(u=>`<mergeCell ref="${u}"/>`).join('')}</mergeCells>`:''}<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;});
    const estilos=H+`<styleSheet xmlns="${NS}spreadsheetml/2006/main"><fonts count="${fu.length}">${fu.join('')}</fonts><fills count="${re.length}">${re.join('')}</fills><borders count="${bo.length}">${bo.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xf.length}">${xf.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    const nom=h=>h.nombre||'NOTAM',abs=r=>r.replace(/([A-Z]+)(\d+)/g,'$$$1$$$2');
    return zip([
      ['[Content_Types].xml',H+`<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="${RT}package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${RT}officedocument.spreadsheetml.sheet.main+xml"/>${HO.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${RT}officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${RT}officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels',H+`<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${OR}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml',H+`<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${OR}"><sheets>${HO.map((h,i)=>`<sheet name="${nom(h)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><definedNames>${HO.map((h,i)=>h.filtro?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${nom(h)}'!${abs(h.filtro)}</definedName>`:'').join('')}${HO.map((h,i)=>`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${nom(h)}'!$${h.fija}:$${h.fija}</definedName>`).join('')}</definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${NS}package/2006/relationships">${HO.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${OR}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${HO.length+1}" Type="${OR}/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml',estilos],...hojas.map((h,i)=>[`xl/worksheets/sheet${i+1}.xml`,h])]);
  }
  /* alto de una fila: ancho útil de la columna en puntos (unos 5,45 por unidad de Excel) */
  const altoX=(t,w,z,b)=>parte(t,x=>ancho(x,b?1:0,z),w*5.45).length*z*1.36+5;
  const excel=()=>libro(hojaClasico()),excel2=()=>libro(hojaDetalle()),excelAmbos=()=>libro({...hojaDetalle(),nombre:'Detallado'},{...hojaClasico(),nombre:'Clásico'});
  function hojaClasico(){
    const F=filas(),T={b:1,z:12,f:AMA,h:'center'};
    return{cols:[17,125],fija:1,filtro:'A1:B'+(F.length+1),filas:[{h:20,c:[['NOTAM',T],['DESCRIPCIÓN',T]]},
      ...F.map(([n,t],i)=>({h:altoX(t,125,11),c:[[n,T],[t,i%2?{}:{f:AZU}]]})),{h:20,c:[['',T],[PIE(),T]]},{h:20,c:[['',T],[PIE2(),T]]}]};
  }

  /* ---------- PDF con letra Helvetica (la trae todo lector); anchos por letra desde el espacio ---------- */
  const AN=['278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584','278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584'].map(x=>x.split(',').map(Number));
  const ancho=(t,b,s)=>{let w=0;for(const c of t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')){const k=AN[b][c.charCodeAt(0)-32];w+=k===undefined?600:k;}return w*s/1000;};
  const lt=t=>'('+t.replace(/[\u2013\u2014]/g,'-').replace(/[^\x20-\xff]/g,'?').replace(/[\\()]/g,'\\$&')+')';
  function pdf(){
    const W=792,Hh=612,M=26,C1=84,s=9.5,il=12.4,X2=M+C1,A2=W-2*M-C1,F=filas(),pags=[];let o,y;
    const col=h=>[0,2,4].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
    const caja=(x,yy,w,h,f)=>{o+=`${col(f)} rg 0 0 0 RG .6 w ${x} ${(yy-h).toFixed(2)} ${w} ${h.toFixed(2)} re B\n`;};
    const txt=(t,x,yy,b,z)=>{o+=`BT 0 g /F${b+1} ${z} Tf ${x.toFixed(2)} ${yy.toFixed(2)} Td ${lt(t)} Tj ET\n`;};
    const cen=(t,x,w,yy,z)=>txt(t,x+(w-ancho(t,1,z))/2,yy,1,z);
    const pagina=()=>{o='';pags.push(null);y=Hh-M;caja(M,y,C1,17,AMA);caja(X2,y,A2,17,AMA);cen('NOTAM',M,C1,y-12.4,10.5);cen('DESCRIPCIÓN',X2,A2,y-12.4,10.5);y-=17;};
    const cierra=()=>{pags[pags.length-1]=o;};
    pagina();
    F.forEach(([n,t],i)=>{let l=parte(t,x=>ancho(x,0,s),A2-8);const tope=Hh-2*M-17-37;
      /* si no cabe pasa a otra hoja; si es más alto que una hoja se parte */
      while(l.length){let cabe=Math.floor((y-M-37-5)/il);if(cabe<l.length&&l.length*il+5<=tope){cierra();pagina();cabe=l.length;}else if(cabe<1){cierra();pagina();cabe=Math.floor((y-M-37-5)/il);}
        const q=l.splice(0,cabe),h=q.length*il+5;caja(M,y,C1,h,AMA);caja(X2,y,A2,h,i%2?'FFFFFF':AZU);cen(n,M,C1,y-h/2-3.6,10.5);q.forEach((r,k)=>txt(r,X2+4,y-il*(k+1)+.6,0,s));y-=h;}});
    caja(M,y,C1,17,AMA);caja(X2,y,A2,17,AMA);cen(PIE(),X2,A2,y-12.4,10.5);y-=17;caja(M,y,C1,17,AMA);caja(X2,y,A2,17,AMA);cen(PIE2(),X2,A2,y-12.4,10.5);cierra();
    return pdfHojas(pags,W,Hh);
  }
  function pdfHojas(pags,W,Hh){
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
    cv.width=W;cv.height=F.reduce((a,f)=>a+f[1].length*il,0)+3*il+1;
    const caja=(x,y,w,h,c)=>{g.fillStyle='#'+c;g.fillRect(x,y,w,h);g.strokeStyle='#000';g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1+(x?0:1),h);};
    const cen=(t,x,w,y,h)=>{g.font=fb;g.fillStyle='#000';g.textAlign='center';g.fillText(t,x+w/2,y+h/2+1);g.textAlign='left';};
    g.textBaseline='middle';let y=0;const borde=(a,b)=>{caja(0,y,C1,il,AMA);caja(C1,y,W-C1,il,AMA);cen(a,0,C1,y,il);cen(b,C1,W-C1,y,il);y+=il;};
    borde('NOTAM','DESCRIPCIÓN');
    F.forEach(([n,l],i)=>{const h=l.length*il;caja(0,y,C1,h,AMA);caja(C1,y,W-C1,h,i%2?'FFFFFF':AZU);cen(n,0,C1,y,h);g.font=fr;g.fillStyle='#000';l.forEach((t,k)=>g.fillText(t,C1+5,y+il*k+il/2+1));y+=h;});
    borde('',PIE());borde('',PIE2());
    return new Promise((si,no)=>cv.toBlob(b=>b?si(b):no(Error('imagen')),'image/png'));
  }

  /* ---------- formato detallado ---------- */
  const TINTA='0F172A',GRIS='475569',LIN='CBD5E1',SUAVE='F1F5F9',CE={cerrada:'B91C1C',limitada:'B45309',fuera:'7E22CE',obra:'0369A1',aviso:'0369A1'};
  /* los mismos NOTAM del clásico, en grupos: primero lo que toca la operación ese día */
  function detalle(){
    const D0=N.ST.dia,P={cerrada:0,limitada:1,fuera:2,obra:3,aviso:4},v=vivos().map(n=>{const r=NOTAM.ratos(n,D0,D0+DIA),o=N.oper(n);
      return{n,o,hoy:r.length>0,num:n.num,est:N.NEF[n.ef],ef:n.ef,tit:N.titulo(n),des:N.describe(n),
        hor:r.length?N.ratosT({r}).replace(/^t/,'T').replace(/ · /g,'\n'):n.ini>=D0+DIA?'Todavía no empieza':'No activo ese día',
        vig:(n.ini?'Desde '+fh(n.ini):n.perm?'Permanente':'Sin fecha de inicio')+(n.fin<Infinity?'\nHasta '+fh(n.fin)+(n.est?' (estimado)':''):n.ini?'\n'+(n.perm?'Permanente':'Hasta nuevo aviso'):''),
        af:N.donde(o),quien:N.quien(n),orig:[n.b,n.c,n.d].filter(Boolean).join(' ')+' '+n.texto.replace(/\s*\n\s*/g,' ')};});
    v.sort((a,b)=>P[a.ef]-P[b.ef]||a.num.localeCompare(b.num));
    const G=[['Afectan la operación de T1, T2 o carga ese día',x=>x.hoy&&x.o.c==='si'&&x.o.niv!=='baja'],['Empiezan después de ese día',x=>!x.hoy],['Por revisar: el texto no dice a quién afecta',x=>x.hoy&&x.o.c==='rev'],['En T1, T2 o carga, pero sin cambio para la operación',x=>x.hoy&&x.o.c==='si'&&x.o.niv==='baja'],['Procedimientos de vuelo',x=>x.hoy&&x.o.c==='proc'],['Otras zonas: hangares, militar o mantenimiento',x=>x.hoy&&x.o.c==='no']];
    const h=v.filter(x=>x.hoy);
    return{g:G.map(([t,f])=>[t,v.filter(f)]).filter(x=>x[1].length),k:[[h.length,'vigentes ese día'],[h.filter(x=>x.ef==='cerrada').length,'con cierre'],[h.filter(x=>x.o.c==='si'&&x.o.niv!=='baja').length,'afectan T1, T2 o carga'],[v.length-h.length,'empiezan después']]};
  }
  const FECHAS=()=>[['Día del informe',fvDia(N.ST.dia)],['Generado',ahora()],['Lista de NOTAM actualizada',fh(selloT())+' HL']];
  const TIT='Reporte diario de NOTAM',SUB='Aeropuerto El Dorado · SKBO / BOG';
  const vieja=()=>selloT()<N.ST.dia?'La lista de NOTAM es anterior al día del informe: confírmala con la oficial.':'';
  const NOTA='Horas en hora local de Bogotá (HL); en el texto original van en UTC. A quién afecta y la descripción se deducen del texto y del mapa: no reemplazan el NOTAM oficial.';
  /* dibuja en hojas (PDF, alto Hh) o en una sola tira (imagen, Hh infinito).  L: {mide(t,z,b), caja(x,y,w,h,fondo), txt(t,x,y,z,b,color), hoja()}, y hacia abajo */
  function pinta2(L,W,Hh){
    const M=26,A=W-2*M,C=[56,74,296,84,114,A-624],X=C.map((_,i)=>M+C.slice(0,i).reduce((a,b)=>a+b,0)),fin=Hh-30,D=detalle();let y=0;
    const lin=(t,w,z,b)=>parte(t,x=>L.mide(x,z,b),w),TH=['NOTAM','Estado','Qué pasa','Ese día (HL)','Vigencia (HL)','A quién afecta'];
    const cab=()=>{L.caja(M,y,A,19,'1E3A5F');TH.forEach((t,i)=>L.txt(t,X[i]+6,y+13,9,1,'FFFFFF'));y+=19;};
    L.hoja();L.caja(0,0,W,66,TINTA);L.txt(TIT,M,30,19,1,'FFFFFF');L.txt(SUB,M,49,10.5,0,'CBD5E1');
    y=76;const af=(A-16)/3;FECHAS().forEach(([k,v],i)=>{const x=M+i*(af+8);L.caja(x,y,af,38,SUAVE);L.txt(k,x+9,y+14,8.5,0,GRIS);L.txt(v,x+9,y+30,12.5,1,TINTA);});y+=46;
    const ak=(A-24)/4;D.k.forEach(([n,t],i)=>{const x=M+i*(ak+8);L.caja(x,y,ak,30,i===1&&n?'FEE2E2':'E0EAF5');const s=String(n);L.txt(s,x+9,y+21,16,1,i===1&&n?CE.cerrada:'1E3A5F');L.txt(t,x+15+L.mide(s,16,1),y+20,9.5,0,TINTA);});y+=38;
    if(vieja()){L.caja(M,y,A,18,'FEF3C7');L.txt(vieja(),M+9,y+12.6,9.5,1,'78350F');y+=25;}
    cab();
    for(const [t,l] of D.g){
      l.forEach((f,i)=>{
        const q=[[[f.num,9.5,1,TINTA]],[],[...lin(f.tit,C[2]-12,9.8,1).map(s=>[s,9.8,1,TINTA]),...lin(f.des,C[2]-12,9,0).map(s=>[s,9,0,'1E293B']),...lin(f.orig,C[2]-12,7.4,0).map(s=>[s,7.4,0,'64748B'])],
          lin(f.hor,C[3]-10,9,1).map(s=>[s,9,1,TINTA]),lin(f.vig,C[4]-10,8.4,0).map(s=>[s,8.4,0,'1E293B']),[...lin(f.af,C[5]-10,9,1).map(s=>[s,9,1,TINTA]),...lin(f.quien,C[5]-10,8.4,0).map(s=>[s,8.4,0,'1E293B'])]];
        const al=c=>c.reduce((a,s)=>a+s[1]*1.27,0),h=Math.max(24,...q.map(al))+10,g=i?0:19;
        if(y+g+h>fin){L.hoja();y=24;cab();}
        if(g){L.caja(M,y,A,18,'DBE4EE');L.txt(`${t} (${l.length})`,M+6,y+12.6,9.8,1,TINTA);y+=18;}
        L.caja(M,y,A,h,i%2?'F8FAFC':'FFFFFF');L.caja(M,y,3,h,CE[f.ef]);L.caja(M,y+h-.6,A,.6,LIN);
        q.forEach((c,k)=>{let yy=y+4;for(const [s,z,b,co] of c){yy+=z*1.27;L.txt(s,X[k]+6,yy-z*.2,z,b,co);}});
        const we=L.mide(f.est,8,1)+12;L.caja(X[1]+4,y+6,we,14,CE[f.ef]);L.txt(f.est,X[1]+10,y+16,8,1,'FFFFFF');
        y+=h;});
    }
    if(!D.g.length){L.txt('No hay NOTAM para este día en la lista usada.',M+6,y+18,10,0,TINTA);y+=28;}
    const no=lin(NOTA,A,8,0);if(y+8+no.length*11>fin){L.hoja();y=24;}y+=8;no.forEach(s=>{y+=11;L.txt(s,M,y,8,0,GRIS);});return y+14;
  }
  const rgb=h=>[0,2,4].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' ');
  function pdf2(){
    const W=792,Hh=612,pg=[];const t=(s,x,y,z,b,c)=>`BT ${rgb(c)} rg /F${b?2:1} ${z} Tf ${x.toFixed(2)} ${(Hh-y).toFixed(2)} Td ${lt(s)} Tj ET\n`;
    pinta2({mide:(s,z,b)=>ancho(s,b?1:0,z),hoja:()=>pg.push(''),caja:(x,y,w,h,f)=>{pg[pg.length-1]+=`${rgb(f)} rg ${x.toFixed(2)} ${(Hh-y-h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f\n`;},txt:(...a)=>{pg[pg.length-1]+=t(...a);}},W,Hh);
    const p=`${TIT} · ${fvDia(N.ST.dia)} · Generado ${ahora()}`;
    return pdfHojas(pg.map((o,i)=>{const q=`Página ${i+1} de ${pg.length}`;return o+t(p,26,Hh-14,8,0,GRIS)+t(q,W-26-ancho(q,0,8),Hh-14,8,0,GRIS);}),W,Hh);
  }
  function imagen2(){
    const W=792,K=2,cv=document.createElement('canvas'),g=cv.getContext('2d'),le=(z,b)=>{g.font=(b?'bold ':'')+z+'px Arial, Helvetica, sans-serif';},op=[];
    const mide=(s,z,b)=>{le(z,b);return g.measureText(s).width;};
    const h=pinta2({mide,hoja:()=>{},caja:(...a)=>op.push(()=>{g.fillStyle='#'+a[4];g.fillRect(...a.slice(0,4));}),txt:(s,x,y,z,b,c)=>op.push(()=>{le(z,b);g.fillStyle='#'+c;g.fillText(s,x,y);})},W,Infinity);
    cv.width=W*K;cv.height=Math.ceil(h)*K;g.scale(K,K);g.fillStyle='#fff';g.fillRect(0,0,W,h+1);op.forEach(f=>f());
    return new Promise((si,no)=>cv.toBlob(b=>b?si(b):no(Error('imagen')),'image/png'));
  }
  function hojaDetalle(){
    const D=detalle(),w=[11,15,40,62,20,26,26,34,70],n=w.length,F=[],une=[],lleno=(t,e)=>w.map((_,i)=>[i?'':t,e]),ancha=(t,e,h)=>{F.push({h,c:lleno(t,e)});une.push(`A${F.length}:I${F.length}`);};
    ancha(TIT+' · '+SUB,{b:1,z:16,c:'FFFFFF',f:TINTA,sin:1},32);
    for(const [k,v] of FECHAS()){const r=F.length+1;F.push({h:20,c:w.map((_,i)=>[i===0?k:i===3?v:'',{b:i>2?1:0,z:i>2?12:11,c:i>2?TINTA:GRIS,f:SUAVE,sin:1}])});une.push(`A${r}:C${r}`,`D${r}:I${r}`);}
    ancha(D.k.map(([a,t])=>a+' '+t).join('   ·   '),{b:1,z:11,c:'1E3A5F',f:'E0EAF5',sin:1},22);
    if(vieja())ancha(vieja(),{b:1,z:11,c:'78350F',f:'FEF3C7',sin:1},22);
    const T={b:1,z:11,c:'FFFFFF',f:'1E3A5F'};F.push({h:22,c:['NOTAM','Estado','Resumen','Qué pasa','Ese día (HL)','Vigencia (HL)','A quién afecta','Aviones','Texto original (UTC)'].map(t=>[t,T])});const fija=F.length;
    for(const [t,l] of D.g){ancha(`${t} (${l.length})`,{b:1,z:11,f:'DBE4EE'},20);
      l.forEach((f,i)=>{const b=i%2?'F8FAFC':'FFFFFF',e={z:10,f:b,v:'top'},B={...e,b:1},c=[[f.num,B],[f.est,{b:1,z:10,c:'FFFFFF',f:CE[f.ef],h:'center'}],[f.tit,B],[f.des,e],[f.hor,B],[f.vig,e],[f.af,B],[f.quien,e],[f.orig,{...e,z:9,c:GRIS}]];
        F.push({h:Math.max(22,...c.map(([s,x],k)=>altoX(s,w[k]-1.5,x.z,x.b))),c});});}
    ancha(NOTA,{z:9,c:GRIS,sin:1},28);
    return{cols:w,filas:F,une,fija,linea:LIN};
  }

  /* ---------- entregar ---------- */
  const KR='psn_v139_rep',MOD={clasico:{xlsx:excel,pdf,png:imagen},detallado:{xlsx:excel2,pdf:pdf2,png:imagen2}};
  let modo='clasico';try{if(localStorage.getItem(KR)==='detallado')modo='detallado';}catch(e){}
  function ponModo(m){modo=m;try{localStorage.setItem(KR,m);}catch(e){}document.querySelectorAll('[data-repm]').forEach(b=>{const s=b.dataset.repm===m;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s);});}
  function baja(b,n){const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
  async function reporte(q){
    if(!filas().length){toast('No hay NOTAM para el reporte de ese día.',true);return;}
    try{
      if(q==='env'){const f=new File([await MOD[modo].png()],nombre('png',modo),{type:'image/png'});await navigator.share({files:[f],title:'Reporte diario de NOTAM'});return;}
      baja(await MOD[modo][q](),nombre(q,modo));toast(`Reporte ${modo==='clasico'?'clásico':'detallado'} descargado. Lista del ${sello()}`);
    }catch(e){if(e.name!=='AbortError')toast('No se pudo crear el reporte.',true);}
  }
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rep]');if(b)reporte(b.dataset.rep);const m=e.target.closest&&e.target.closest('[data-repm]');if(m)ponModo(m.dataset.repm);});
  ponModo(modo);
  try{const no=!(navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.png',{type:'image/png'})]}));document.querySelectorAll('[data-rep="env"]').forEach(b=>{b.hidden=no;});}catch(e){}
  Object.assign(N,{rep:{filas,sello,detalle,excel,pdf,imagen,excel2,pdf2,imagen2,ponModo,excelAmbos,baja,selloT}});
})();
