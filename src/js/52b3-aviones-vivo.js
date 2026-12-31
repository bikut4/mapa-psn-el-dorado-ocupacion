/* ===================== v171: AVIONES CON SU MODELO Y SU AEROLÍNEA (Tiempo real) =====================
   Los mismos aviones de la Simulación 3D, vistos desde arriba.  No hay imágenes que descargar: cada combinación de modelo y
   aerolínea se dibuja una sola vez en la tarjeta gráfica (avion3d de 52b1 con el sombreador de 52b), se le pone la sombra y
   el nombre, y queda como una imagen que el mapa mueve y acerca igual que cualquier otra.
   - En el mapa real van en metros reales y con la rueda de nariz en el martillo pintado de su PSN (48b9), como en la simulación.
   - En el esquema van en el lugar y con el tamaño del icono de siempre, sobre un disco del color de su operación.
   - Nacional / internacional / por confirmar pasa al color del rótulo, que siempre mide lo mismo en pantalla.
   - Si el equipo no tiene WebGL 2, quedan las siluetas de siempre.
   Lo llama `marca()` de 37 con lo que hay en cada PSN. */
if(PAGINA==='vivo'||PAGINA==='restr')window.__avv=(function(){
  const W3=window.__mundo,MT=window.__mart,rad=Math.PI/180,NSV='http://www.w3.org/2000/svg',TACT=matchMedia('(pointer:coarse)').matches;
  /* aerolíneas que vuelan a Bogotá y no están en la lista de la simulación; colores aproximados, solo para distinguir */
  const MAS={DWI:['ARAJET',[.36,.12,.52],0,'800'],FFT:['FRONTIER',[.02,.36,.20],0,'800'],MAA:['mas',[.80,.10,.12],0,'800'],ACL:['AERCARIBE',[.05,.20,.50],0,'700'],CJT:['CARGOJET',[.10,.12,.16],0,'700'],AJT:['AMERIJET',[.75,.06,.10],0,'700'],
    UAE:['Emirates',[.78,.06,.08],0,'700'],QTR:['QATAR',[.36,.03,.17],0,'700'],JOS:['DHL',[.98,.80,.02],0,'800',[.98,.80,.02]],EDW:['Edelweiss',[.75,.08,.12],0,'700'],EJC:['EJÉRCITO',[.20,.27,.16],0,'600'],ARC:['ARMADA',[.05,.15,.35],0,'600']};
  const NOM={AV:'Avianca',QT:'Avianca Cargo','2K':'Avianca',LA:'LATAM','4C':'LATAM Cargo',L7:'LATAM Cargo',P5:'Wingo',JA:'JetSMART',VE:'Clic','9R':'SATENA',CM:'Copa',AA:'American',UA:'United',DL:'Delta',IB:'Iberia',UX:'Air Europa',AF:'Air France',KL:'KLM',LH:'Lufthansa',TK:'Turkish',AM:'Aeroméxico','5X':'UPS',FX:'FedEx',B6:'JetBlue',NK:'Spirit',AC:'Air Canada',VB:'Viva',AR:'Aerolíneas Arg.','5Y':'Atlas Air',K4:'Kalitta',D5:'DHL',AS:'Aerosucre',Y4:'Volaris',G3:'GOL',AD:'Azul',H2:'SKY',BA:'British',AZ:'ITA',PU:'Plus Ultra',E9:'World2Fly',FF:'Fuerza Aérea',PN:'Policía',
    DWI:'Arajet',FFT:'Frontier',MAA:'mas',ACL:'Aercaribe',CJT:'Cargojet',AJT:'Amerijet',UAE:'Emirates',QTR:'Qatar',JOS:'DHL',EDW:'Edelweiss',EJC:'Ejército',ARC:'Armada'};
  const deCs=v=>{const s=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!s||/^(HK|HP|CC|XA|N)\d/.test(s))return'';const t=s.slice(0,3);if(/^[A-Z]{3}\d/.test(s))return MAS[t]?t:W3.OACI[t]||'';return/^[A-Z0-9]{2}\d/.test(s)?W3.aerolinea(s):'';};
  /* sin vuelo conocido: por la matrícula, y si no por lo último que voló ese avión */
  const deMat=m=>{m=String(m||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return/^N\d+AV$|^HK\d{4}AV$/.test(m)?'AV':/^CC(AW|DI)[A-Z]$/.test(m)?'JA':/^CCB[A-Z]{2}$/.test(m)?'LA':/^HP\d{4}/.test(m)?'CM':/^FAC/.test(m)?'FF':/^PNC/.test(m)?'PN':/^EJC/.test(m)?'EJC':/^ARC/.test(m)?'ARC':'';};
  const bita=()=>(VIVO.os&&VIVO.os.bitacora)||[];
  function aero(a){let k=deCs(a.cs)||deMat(a.matricula)||deMat(a.cs);
    if(!k&&a.icao)for(const e of bita())if(e.icao===a.icao&&(k=deCs(e.cs_out)||deCs(e.cs_in)||deCs(e.cs)))break;return k;}
  /* modelo: el que se conoce; si falta, el que más usa esa aerolínea estos días y quepa en la PSN (queda anotado como supuesto) */
  let FLO=null,FLOB=null;
  function flota(k){const B=bita();if(FLOB!==B){FLOB=B;FLO=new Map();for(const e of B){const q=deCs(e.cs_in||e.cs_out||e.cs),m=q&&perModelo(e.tipo);if(!m||!catOf(m))continue;let c=FLO.get(q);if(!c)FLO.set(q,c=new Map());c.set(m,(c.get(m)||0)+1);}}
    return FLO.get(k);}
  const TIP={A:'CN2',B:'AT7',C:'320',D:'763',E:'788',F:'74H'};
  function modelo(a,k,id){if(a.modelo&&(ACFT[a.modelo]||ENVERG[a.modelo]))return[a.modelo,0];
    const F=!a.cat&&k&&flota(k);if(F){const L=[...F].sort((x,y)=>y[1]-x[1]).filter(([m])=>!id||!P[id]||'ABCDEF'.indexOf(catOf(m))<='ABCDEF'.indexOf(P[id].max));if(L.length)return[L[0][0],1];}
    const mx=id&&P[id]?P[id].max:'C',c=a.cat||(mx<'C'?mx:'C');return[TIP[c]||'320',1];}

  /* ---------- dibujo de cada avión ---------- */
  let gl=null,PR3=null,U={},lienzo=null,mal=false,fallos=0,cola=[],anda=false;const HECHO=new Map();
  function motor(){ /* contexto propio, pequeño; el sombreador se compila aparte para no trabar la página */
    lienzo=document.createElement('canvas');gl=lienzo.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!gl)return false;
    const limpio=s=>s.replace(/\/\*[\s\S]*?\*\//g,''),sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,limpio(s));gl.compileShader(o);return o;};
    PR3=gl.createProgram();gl.attachShader(PR3,sh(gl.VERTEX_SHADER,W3.SH.VS));gl.attachShader(PR3,sh(gl.FRAGMENT_SHADER,W3.SH.FS));gl.linkProgram(PR3);
    lienzo.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;PR3=null;U={};});return true;}
  async function listo(){const x=gl.getExtension('KHR_parallel_shader_compile');if(x)for(let i=0;i<400&&gl&&!gl.getProgramParameter(PR3,x.COMPLETION_STATUS_KHR);i++)await new Promise(r=>setTimeout(r,25));
    if(!gl)return false;if(!gl.getProgramParameter(PR3,gl.LINK_STATUS)){console.warn('aviones:',gl.getProgramInfoLog(PR3));return false;}
    gl.useProgram(PR3);const u=n=>U[n]||(U[n]=gl.getUniformLocation(PR3,n)),f1=(n,v)=>gl.uniform1f(u(n),v),f3=(n,v)=>gl.uniform3fv(u(n),v),f4=(n,v)=>gl.uniform4fv(u(n),v);
    /* mediodía con cielo claro, luz casi vertical para que no se note hacia dónde gira cada avión */
    f3('ojo',[0,70,0]);{const s=[.22,.95,-.20],l=Math.hypot(...s);f3('sol',s.map(x=>x/l));}f3('luz',[1.62,1.52,1.36]);f3('amb',[.36,.41,.49]);f3('hor',[.46,.58,.70]);f3('cen',[.085,.215,.52]);
    f1('nie',1e7);f1('noche',0);f1('seg',0);f1('txs',.001);f1('alc',0);f1('solo',0);f1('cab',0);f1('inte',0);f1('den',0);f3('lz',[0,0,0]);f4('MR',[0,0,1,1]);gl.uniform1i(u('nfa'),0);gl.uniform2f(u('let_'),0,0);
    gl.uniformMatrix4fv(u('ms'),false,new Float32Array([0,0,0,0,0,0,0,0,0,0,0,0,9,9,9,1])); /* sin mapa de sombras: todo queda al sol */
    ['M1','AT','LU','F1','F2'].forEach((n,i)=>{const l=u(n);if(l)gl.uniform1i(l,i);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);});
    {const l=u('SO');if(l)gl.uniform1i(l,5);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1,1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);}
    return true;}
  const css=c=>'rgb('+c.map(v=>Math.round(255*Math.pow(Math.min(1,Math.max(0,v)),.72))).join(',')+')';
  const MARG=1.10; /* espacio alrededor, para la sombra */
  function pinta(k,mod,ca){
    const v=avDe(mod,null),d=v.d,M=W3.avion3d(d,v.k,1),D=M.g.datos(),lado=Math.max(d.l,d.b)*MARG,A=(W3.AER[k]||MAS[k]||W3.AER['']),cl=A[1][0]+A[1][1]+A[1][2]>1.9;
    const px=Math.min(TACT?620:900,Math.round(lado*(TACT?11:15))),n=Math.min(px*2,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),u=q=>U[q]||(U[q]=gl.getUniformLocation(PR3,q));
    if(lienzo.width!==n){lienzo.width=lienzo.height=n;}
    gl.viewport(0,0,n,n);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const va=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,D.v,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,D.i,gl.STATIC_DRAW);
    gl.vertexAttrib4f(3,0,0,0,-Math.PI/2);gl.vertexAttrib3f(4,...A[1].map(v=>Math.pow(v,1.4)));gl.vertexAttrib4f(5,1,1,1,0);
    const h=lado/2;gl.uniformMatrix4fv(u('pv'),false,new Float32Array([1/h,0,0,0, 0,0,-1/60,0, 0,-1/h,0,0, 0,0,.5,1]));
    gl.uniform4f(u('fus'),M.L,M.r,M.yc,0);gl.uniform4f(u('liv'),cl||A[4]?2:1,M.p2||0,ca?2:k?1:0,k==='D5'||k==='JOS'||k==='NK'?0:1);
    gl.uniform3fv(u('tcu'),A[4]||[.70,.71,.73]);gl.uniform3fv(u('tmo'),A[2]||[.60,.61,.63]);
    gl.drawElements(gl.TRIANGLES,D.n,D.i instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,0);
    gl.bindVertexArray(null);gl.deleteVertexArray(va);gl.deleteBuffer(vb);gl.deleteBuffer(ib);
    /* a la medida final, con la sombra sobre el piso y el nombre a lo largo del techo */
    const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d'),e=px/lado;x.imageSmoothingQuality='high';
    x.save();x.shadowColor='rgba(8,12,20,.62)';x.shadowBlur=1.5*e;x.shadowOffsetX=.5*e;x.shadowOffsetY=.7*e;x.drawImage(lienzo,0,0,px,px);x.restore();
    if(k&&A[0]){const al=Math.min(M.r*1.02,3),z0=-M.L/2+M.r*3.1,la=M.L*(d.high?.16:.21);x.save();x.translate(px/2,px/2+(z0+la/2)*e);x.rotate(-Math.PI/2);x.font=A[3]+' '+(al*e).toFixed(1)+'px system-ui,"Segoe UI",Roboto,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';
      x.fillStyle=A[4]?(cl||A[4][0]>.9?(k==='NK'?'#111':'#b0121b'):'#f5f7fa'):cl?'#0b1f5c':css(A[1]);x.fillText(A[0],0,0,la*e);x.restore();}
    if(gl.isContextLost())return null; /* se perdió a media imagen: saldría vacía */
    return new Promise(r=>c.toBlob(b=>r(b?{u:URL.createObjectURL(b),lado,b}:null),'image/png'));}
  /* v188: cada avión ya dibujado queda guardado en el equipo; la próxima vez sale de ahí, sin encender la tarjeta gráfica.
     Si cambian los modelos o los colores, sube el número de ALM */
  const ALM='psn-aviones-v188',dirA=n=>'/avion/'+encodeURIComponent(n);let alm=null;
  const abre=()=>alm||(alm=('caches' in window?caches.open(ALM).then(c=>{caches.keys().then(L=>L.forEach(k=>{if(k.startsWith('psn-aviones-')&&k!==ALM)caches.delete(k);}));return c;}):Promise.resolve(null)).catch(()=>null));
  async function guardado(n){try{const c=await abre(),r=c&&await c.match(dirA(n));if(!r)return null;const b=await r.blob(),lado=+r.headers.get('x-lado');return lado&&b.size>300?{u:URL.createObjectURL(b),lado}:null;}catch(e){return null;}}
  async function guarda(n,r){try{const c=await abre();if(c)await c.put(dirA(n),new Response(r.b,{headers:{'content-type':'image/png','x-lado':String(r.lado)}}));}catch(e){}delete r.b;}
  async function corre(){if(anda)return;anda=true;
    try{for(const q of cola.slice()){const h=HECHO.get(q[0]);if(q[4]||h.u)continue;q[4]=1;const r=await guardado(q[0]);if(r)Object.assign(h,r);}
      cola=cola.filter(q=>!HECHO.get(q[0]).u);vuelve();
      if(cola.length&&!gl&&!mal){if(!motor())mal=true;else if(!await listo()&&gl)throw new Error('sombreador');}
      while(cola.length&&!mal&&gl){const q=cola[0];if(!HECHO.get(q[0]).u){const r=await pinta(q[1],q[2],q[3]);if(!r){if(gl&&gl.isContextLost()){gl=null;PR3=null;U={};}if((q[5]=(q[5]||0)+1)<4)break;}else{Object.assign(HECHO.get(q[0]),r);guarda(q[0],r);fallos=0;}}cola.shift();
        if(!cola.length||cola.length%6===0)vuelve();await new Promise(r=>setTimeout(r,8));}
    }catch(e){ /* v188: un tropiezo ya no deja la página sin aviones: se abre otra vez y se reintenta, con más espera cada vez */
      gl=null;PR3=null;U={};if(++fallos>4)mal=true;console.warn('aviones:',e);}
    anda=false;if(mal)cola=[];else if(cola.length)setTimeout(corre,400*(1+fallos*2));vuelve();
    /* con todo listo se devuelve la memoria de la tarjeta gráfica; si llega un modelo nuevo se vuelve a abrir */
    clearTimeout(corre.t);corre.t=setTimeout(()=>{if(!anda&&!cola.length&&gl){const x=gl.getExtension('WEBGL_lose_context');gl=null;PR3=null;U={};lienzo=null;if(x)x.loseContext();}},20000);}
  function imagen(k,mod,ca){const av=avDe(mod,null).k,n=(k||'-')+'|'+av+(ca?'|c':'');let r=HECHO.get(n);if(!r){HECHO.set(n,r={});cola.push([n,k,mod,ca]);corre();}return r.u?r:null;}

  /* ---------- en el mapa ---------- */
  const capa=document.createElementNS(NSV,'g'),rot=document.createElementNS(NSV,'g');capa.id='g-avv';rot.id='g-avr';nodesG.before(capa);nodesG.after(rot);
  const AV=new Map();let ult=null,turno=0,aviso=null;
  const vuelve=()=>{cancelAnimationFrame(turno);turno=requestAnimationFrame(()=>{if(ult)dibuja(...ult);if(aviso)aviso();});};
  const el=(t,a,p)=>{const e=document.createElementNS(NSV,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e;};
  /* dónde queda el avión: centro y giro, en unidades del mapa */
  function sitio(id,mod){const n=nodes[id],p=L[id];if(!window.__geoOn)return{x:p.x,y:p.y,g:p.rot||0};
    const q=MT.dim(mod,null),N=OBRA.NUE[id],M=MT.MART[id];
    if(N){const a=OBRA.punto(N[1],N[0]),z=OBRA.punto(1429,N[0]),l=Math.hypot(a[0]-z[0],a[1]-z[1]),u=[(a[0]-z[0])/l,(a[1]-z[1])/l];return{x:a[0]-u[0]*q.nariz*SC,y:a[1]-u[1]*q.nariz*SC,g:Math.atan2(u[1],u[0])/rad+90};}
    if(M){const h=M[2]*rad,f=MT.martillo(id,q)-q.nariz;return{x:(M[0]+Math.cos(h)*f)*SC,y:(M[1]+Math.sin(h)*f)*SC,g:M[2]+90};}
    return{x:p.x,y:p.y,g:p.rot||0};}
  const vuelo=s=>{const m=/^([A-Z]{3}|[A-Z0-9]{2})(\d.*)$/.exec(String(s||'').replace(/\s/g,''));return m?m[1]+' '+m[2]:String(s||'').trim();};
  function pon(id,o){ /* o: {mod,k,sup,x,y,g,col,txt,det,tenue} */
    let e=AV.get(id);if(!e){const g=el('g',{class:'avv'},capa),r=el('g',{class:'avr'},rot);e={g,r,ha:el('circle',{r:1},g),im:el('image',{},g),rc:el('rect',{rx:5},r),t:el('text',{},r),t2:null};AV.set(id,e);}
    const ca=/^E\d/.test(id)&&!/^(AV|LA|JA|P5|VE|9R)$/.test(o.k)||/F$|77F|M1F/.test(o.mod)||/^(QT|4C|L7|5X|FX|K4|5Y|D5|AS|CJT|AJT|JOS|MAA|ACL)$/.test(o.k),I=o.mod?imagen(o.k,o.mod,ca):null,d=o.mod?avDe(o.mod,null).d:{l:8,b:8};
    const lado=I?window.__geoOn?I.lado*SC:Math.max(nodes[id]&&nodes[id].dim?nodes[id].dim.env:42,12)/d.b*I.lado:0,s=[I&&I.u,o.x,o.y,o.g,lado,o.col,o.txt,o.det,o.tenue,o.cl].join('|');
    e.o=o;e.lado=lado;e.largo=o.mod?(I&&window.__geoOn?d.l*SC:nodes[id]?nodes[id].s:40)/2:0;
    if(e.s!==s){e.s=s;e.g.style.display=I||!o.mod?'':'none';e.im.style.display=I?'':'none';e.ha.style.fill=o.col;if(!I)e.g.setAttribute('transform','translate('+o.x.toFixed(1)+' '+o.y.toFixed(1)+')');e.g.style.opacity=o.tenue?.55:1;
      if(I){if(e.u!==I.u){e.u=I.u;e.im.setAttribute('href',I.u);}for(const [a,v] of [['x',-lado/2],['y',-lado/2],['width',lado],['height',lado]])e.im.setAttribute(a,v.toFixed(2));e.g.setAttribute('transform','translate('+o.x.toFixed(1)+' '+o.y.toFixed(1)+') rotate('+o.g.toFixed(1)+')');}
      e.niv=-1;}
    e.hay=!!I;return e;}
  /* rótulos: miden lo mismo en pantalla con cualquier acercamiento; de cerca suman aerolínea y vuelo */
  function rotula(){const on=window.__geoOn,k=cam.k,niv=k<.19?0:k<.62?1:2,s=1/k;for(const e of AV.values())if(e.o){const v=!on?e.hay:e.o.cl!=='blk'&&(niv<2&&e.o.mod||!e.o.mod);e.ha.style.display=v?'':'none';if(v)e.ha.setAttribute('r',!on?(e.lado/2*.94).toFixed(1):((e.o.mod?niv?10:7.5:4.5)*s).toFixed(1));}
    rot.style.display=on&&LAY.lbl!==false?'':'none';if(!on)return;
    nodesG.style.setProperty('--avk',Math.min(3.2,Math.max(.12,.62/k)).toFixed(3));document.body.classList.toggle('conav-lejos',k<.45);
    for(const e of AV.values()){const o=e.o;if(!o)continue;
      if(e.niv!==niv){e.niv=niv;const t=niv>1&&o.det?o.txt+' · '+o.det:o.txt;e.t.textContent=t;e.r.style.setProperty('--c',o.col);e.r.setAttribute('class','avr'+(o.tenue?' tab':'')+(o.cl?' '+o.cl:''));e.an=t.length*6.5+11;
        e.rc.setAttribute('width',e.an);e.rc.setAttribute('height',17);e.rc.setAttribute('x',-e.an/2);e.rc.setAttribute('y',-8.5);e.t.setAttribute('y',4);}
      const ver=niv&&(o.cl!=='lejos'||niv>1);e.r.style.display=ver?'':'none';if(!ver)continue;
      /* detrás de la cola, hacia la plataforma; el de una PSN cerrada va adelante, para no tapar a la vecina */
      const a=o.g*rad,vx=-Math.sin(a),vy=Math.cos(a),sg=o.cl==='blk'?-1:1,q=sg*(o.cl==='blk'?24*SC:e.largo)+sg*(Math.abs(vx)*e.an/2+Math.abs(vy)*8.5+(o.mod?3:7))*s;
      e.r.setAttribute('transform','translate('+(o.x+vx*q).toFixed(1)+' '+(o.y+vy*q).toFixed(1)+') scale('+s.toFixed(4)+')');}}
  /* m = aviones por PSN, TB = PSN ocupadas solo por el tablero, col = colores por tipo de operación */
  function dibuja(m,TB,col,BQ){ult=[m,TB,col,BQ];const van=new Set(),on=!!window.__geoOn;
    document.body.classList.toggle('conav',!mal);if(mal){capa.replaceChildren();rot.replaceChildren();AV.clear();return;}
    const uno=(id,a,tenue,op,det)=>{const n=nodes[id];if(!n||!L[id]||n.g.style.display==='none')return;const k=aero(a),[mod,sup]=modelo(a,k,id),q=sitio(id,mod),v=vuelo(a.cs||a.matricula);
      const nom=NOM[k]||'',e=pon(id,{mod,k,sup,...q,col,tenue,txt:id,det:det||[nom,v&&nom?v.replace(/^[A-Z]{3} |^[A-Z0-9]{2} (?=\d)/,''):v].filter(Boolean).join(' ')||'sin identificar',...{col:op}});van.add(id);n.g.classList.toggle('tv-img',e.hay);};
    for(const [id,a] of m)uno(id,a,false,a.opcol||col['?']);
    for(const [id,b] of TB)if(!m.has(id))uno(id,{cs:b.s.v[0],cat:b.cat},true,col[b.tipo]||col['?'],[NOM[deCs(b.s.v[0])],b.s.v[0].replace(/^[A-Z0-9]{2}/,''),'· tablero'].filter(Boolean).join(' '));
    if(on)for(const [id,q] of BQ)if(nodes[id]&&L[id]&&nodes[id].g.style.display!=='none'){pon(id,{mod:null,x:L[id].x,y:L[id].y,g:L[id].rot||0,col:q.k==='blk'?'#dc2626':'#ea580c',txt:id+(q.k==='blk'?' ✕':' ⚠'),det:q.por[0],cl:'blk'});van.add(id);}
    /* rodando o en otra parte: el avión solo si la fuente dice hacia dónde apunta (`rumbo`); si no, un punto */
    if(on)for(const a of ((VIVO.cruce&&VIVO.cruce.aeronaves)||[])){if(a.estado!=='rodando'&&a.estado!=='fuera'||a.lat==null||gaDecide(a,a.cat)==='fuera')continue;const w=ll2w(a.lat,a.lon),k=aero(a),[mod,sup]=a.rumbo==null?[null,0]:modelo(a,k,null),ru=a.estado==='rodando',id='~'+(a.icao||a.cs);
      pon(id,{mod,k,sup,x:w.x,y:w.y,g:+a.rumbo||0,col:ru?'#0f172a':'#475569',txt:[NOM[k],vuelo(a.cs||a.matricula).replace(NOM[k]?/^[A-Z]{3} /:/^$/,'')].filter(Boolean).join(' ')||'sin identificar',det:ru?'rodando':'',cl:ru?'':'lejos'});van.add(id);}
    for(const [id,e] of AV)if(!van.has(id)){e.g.remove();e.r.remove();AV.delete(id);if(nodes[id])nodes[id].g.classList.remove('tv-img');}
    rotula();}
  /* al terminar de mover o acercar el mapa se acomodan los rótulos */
  const _gc=window.__geoCam;let kv=0;window.__geoCam=function(){_gc();if(window.__gesto&&window.__gesto())return;if(Math.abs(cam.k-kv)>1e-4){kv=cam.k;rotula();}};
  /* primera vista: las dos terminales y las remotas, en el espacio que dejan los paneles */
  function encuadra(){if(!window.__geoOn)return;let x1=1e9,y1=1e9,x2=-1e9,y2=-1e9;for(const id of IDS){if(!L[id]||/^[GE]/.test(id))continue;x1=Math.min(x1,L[id].x);x2=Math.max(x2,L[id].x);y1=Math.min(y1,L[id].y);y2=Math.max(y2,L[id].y);}
    const cw=vw(),ch=vh(),R=e=>{const q=$(e);if(!q||q.hidden)return null;const r=q.getBoundingClientRect();return r.width&&r.height?r:null;},p=R('tvPanel'),l=R('tvLin');let de=cw-12,ab=ch-70,iz=12,ar=70;
    if(p){if(p.left>cw*.35&&p.height>ch*.5)de=p.left-12;else if(p.top>ch*.35)ab=Math.min(ab,p.top-10);}if(l&&l.top>ch*.4)ab=Math.min(ab,l.top-10);if(ab-ar<120)ar=10;
    const m=130,k=clampK(Math.min((de-iz)/(x2-x1+2*m),(ab-ar)/(y2-y1+2*m)));cam.k=k;cam.cx=(x1+x2)/2+(cw/2-(iz+de)/2)/k;cam.cy=(y1+y2)/2+(ch/2-(ar+ab)/2)/k;applyCam();}
  /* botón para pasar del mapa real al esquema */
  if(PAGINA==='vivo'){const b=document.createElement('button');b.className='tv-ref';b.id='tvReal';const t=()=>{const g=!!window.__geoOn;b.textContent=g?'▦ Ver esquema':'🛰 Ver mapa real';b.title=g?'Cambiar al esquema de posiciones, donde también está el módulo del Swing gate':'Cambiar al mapa real, con la foto del aeropuerto y los aviones en su tamaño';};
    b.onclick=e=>{e.stopPropagation();const g=!window.__geoOn;setGeo(g,{instant:true});if(g)encuadra();else fitAll();t();};
    document.querySelector('#tvPanel .tv-tools').append(b);const _sg=setGeo;setGeo=function(...a){_sg(...a);t();ult&&vuelve();};t();}
  return{dibuja,encuadra,imagen,sitio,alListo(f){aviso=f;}/* v186: 57-restricciones-real.js */,aero,modelo,AV,HECHO,get mal(){return mal;}};
})();
