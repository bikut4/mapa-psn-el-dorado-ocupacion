#!/usr/bin/env node
/* Robot diario de NOTAM: baja los PDF Charlie2 y Alfa2 de la Aerocivil, los lee y deja notam.json.

   Uso:  node tools/notam_robot.mjs <carpeta de salida> [carpeta con PDF]
   - Con carpeta de PDF no entra a internet (pruebas).
   - Sin ella los baja, y SOLO si NOTAM_PERMISO=si: el robots.txt de la Aerocivil no deja que un programa los baje; se
     hace con su permiso, una vez al día a la 01:00 (ver .github/workflows/notam.yml).  Si el sitio lo bloquea, no se evade.
   - Si algo falla, notam.json conserva la última lista buena y anota «fallo» {ts, por}; el programa termina en error
     para que GitHub avise por correo.
   Lee con el mismo código de la página: 49-notam-datos.js y el lector de PDF de 50-notam.js. */
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),lee=f=>fs.readFileSync(path.join(R,f),'utf8');
const PAG='https://www.aerocivil.gov.co/publicaciones/3708/listas-de-verificacion-y-listas-de-notam-validos/';
const [sal,local]=process.argv.slice(2);if(!sal){console.error('Falta la carpeta de salida');process.exit(2);}

const ctx=vm.createContext({console,Response,Blob,DecompressionStream,Uint8Array,localStorage:{getItem:()=>null,setItem(){},removeItem(){}}});
vm.runInContext(lee('src/js/49-notam-datos.js').replace('/*@notam@*/',()=>lee('data/notam.json')),ctx);
const p=lee('src/js/50-notam.js'),i=p.indexOf('/* ---------- PDF a texto'),j=p.indexOf('/* ---------- cargar ----------');
if(i<0||j<i)throw Error('no encontré el lector de PDF en 50-notam.js');
vm.runInContext(p.slice(i,j)+';this.pdfTexto=pdfTexto;',ctx);

const ahora=new Date(),iso=d=>d.toISOString().slice(0,16)+'Z',F=path.join(sal,'notam.json');
const base=JSON.parse(lee('data/notam.json'));let antes=base;
try{const x=JSON.parse(fs.readFileSync(F,'utf8'));if(Array.isArray(x.lista)&&x.lista.length&&Date.parse(x.consulta)>=Date.parse(base.consulta))antes=x;}catch(e){}

const CLASE={charlie2:/charlie[\s_-]*2/i,alfa2:/al(?:f|ph)a[\s_-]*2/i};
async function baja(){
  if(process.env.NOTAM_PERMISO!=='si')throw Error('falta el permiso de la Aerocivil (NOTAM_PERMISO)');
  const pide=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(60000),headers:{'User-Agent':'robot-notam-skbo'}});if(!r.ok)throw Error(`${new URL(u).hostname} respondió ${r.status}`);return r;};
  const h=await(await pide(PAG)).text(),o=[];
  const en=[...h.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>[m[1].replace(/&amp;/g,'&'),m[0].replace(/&amp;/g,'&')]);
  for(const k in CLASE){const x=en.find(e=>CLASE[k].test(e[1]));if(!x)throw Error(`la página ya no trae el enlace de ${k}`);
    const u=new URL(x[0],PAG);if(u.protocol!=='https:'||!/(^|\.)aerocivil\.gov\.co$/.test(u.hostname))throw Error(`el enlace de ${k} no es de la Aerocivil`);
    const r=await pide(u.href),b=Buffer.from(await r.arrayBuffer());o.push([k,b,Date.parse(r.headers.get('last-modified')||'')]);}
  return o;
}
const deCarpeta=()=>Object.keys(CLASE).map(k=>{const f=fs.readdirSync(local).find(n=>/\.pdf$/i.test(n)&&CLASE[k].test(n));if(!f)throw Error('no está el PDF '+k);return[k,fs.readFileSync(path.join(local,f)),NaN];});
/* cuándo hizo la Aerocivil el PDF: su propia fecha o la del servidor */
function hecho(b,mod){const m=/\/(?:ModDate|CreationDate)\s*\(D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(?:([+-])(\d\d)'?(\d\d)?|Z)?/.exec(b.toString('latin1'));
  let t=m?Date.UTC(m[1],m[2]-1,m[3],m[4],m[5])-(m[7]?(m[7]==='-'?-1:1)*(+m[8]*60+ +(m[9]||0))*60000:0):mod;
  return t>0&&t<=ahora.getTime()+3600000?t:ahora.getTime();}

async function corre(){
  const A=local?deCarpeta():await baja(),r={lista:[],fuera:[],malos:[],baja:[]};let act=ahora.getTime();
  for(const [k,b,mod] of A){
    const x=ctx.NOTAM.lista(await ctx.pdfTexto(b));
    if(!x.lista.length&&!x.fuera.length)throw Error(`no pude leer ningún NOTAM en ${k}`);
    for(const c in r)r[c].push(...x[c]);act=Math.min(act,hecho(b,mod));}
  if(act<ahora.getTime()-48*3600000)throw Error('los PDF son del '+iso(new Date(act))+', de hace más de dos días');
  r.lista=r.lista.filter((x,i,l)=>!r.baja.includes(x.n)&&l.findIndex(y=>y.n===x.n)===i);
  const S=ctx.NOTAM.sigue(antes.lista,r,ahora.getTime()/1000);
  /* una caída brusca casi siempre es una lectura a medias */
  if(r.lista.length<3||r.lista.length+S.length<antes.lista.length/2)throw Error(`solo salieron ${r.lista.length} NOTAM de SKBO y antes había ${antes.lista.length}`);
  /* las explicaciones escritas a mano se conservan si el texto no cambió */
  const ll=t=>String(t).toUpperCase().replace(/[^A-Z0-9]/g,''),V={};for(const x of [...base.lista,...antes.lista])V[x.n]=x;
  const lista=r.lista.map(({mio,...x})=>{const v=V[x.n];if(v){if(v.par)x.par=v.par;if(ll(v.e)===ll(x.e))for(const k of ['tit','exp','ef','op','nota','ll'])if(v[k]!==undefined)x[k]=v[k];}return x;});
  return{robot:1,act:iso(new Date(act)),consulta:iso(ahora),fuente:'Listas oficiales de la Aerocivil (Charlie2 y Alfa2)',url:PAG,lista:[...lista,...S],...(S.length?{sigue:S.map(x=>x.n)}:{}),...(r.malos.length?{malos:r.malos}:{})};
}
const deja=d=>{fs.mkdirSync(sal,{recursive:true});fs.writeFileSync(F,JSON.stringify(d));};
try{
  const d=await corre();deja(d);
  /* una copia por día (hora de Bogotá), 90 días */
  const D=path.join(sal,'dias');fs.mkdirSync(D,{recursive:true});fs.writeFileSync(path.join(D,new Date(ahora-5*3600000).toISOString().slice(0,10)+'.json'),JSON.stringify(d));
  fs.readdirSync(D).filter(f=>/^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().slice(0,-90).forEach(f=>fs.unlinkSync(path.join(D,f)));
  console.log(`OK ${d.lista.length} NOTAM de SKBO, lista del ${d.act}`+(d.sigue?`; se conservan ${d.sigue.join(', ')}`:'')+(d.malos?`; sin leer: ${d.malos.join(', ')}`:''));
}catch(e){
  deja({...antes,fallo:{ts:iso(ahora),por:e.message}});console.error('FALLO: '+e.message+'. Queda la última lista buena, del '+antes.act);process.exitCode=1;
}
