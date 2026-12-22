#!/usr/bin/env python3
"""Qué calles y spots usan los vuelos de T1, T2 y carga -> data/uso_calles.json

Abre la página de Plataforma ya armada y pide a su buscador de rutas la salida de cada PSN a las cuatro
cabeceras y la llegada por cada calle de salida de pista.  Es una deducción (la ruta más corta que cumple
las restricciones), no una estadística de operación.
Uso: python3 tools/uso_calles.py      (después de tools/build.py)
"""
import json, os, pathlib
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).resolve().parent.parent
JS="""()=>{
 const M=__plat.motor,red=__plat.red,RG=window.__plReg,Z={T1:i=>['norte','espin_norte','sur','rem_norte','rem_sur'].some(s=>SECTOR_PSN[s](i)),T2:SECTOR_PSN.t2,carga:SECTOR_PSN.carga};
 const c={},s={},n={},sin=[];
 const suma=(o,k,z,id)=>{const x=o[k]=o[k]||{};(x[z]=x[z]||new Set()).add(id);};
 for(const z in Z){const ids=M.LISTA.filter(i=>P[i]&&!['Manto','Recinto'].includes(P[i].gate)&&Z[z](i));n[z]=ids.length;
  for(const id of ids){const cat=P[id].max||'C';let hubo=false;
   for(const k of new Set([cat,cat>'C'?'C':cat])){const cx=RG.ctx(k,false,[]);
    for(const r in M.RWYS){const h=new Set(M.esperas(M.RWYS[r],true)),o=M.opcionesDe(id,(e,i)=>h.has(i),r,cx)[0];
     if(o&&o.r){hubo=true;for(const q of M.calles(o.r))suma(c,q,z,id);if(o.s)suma(s,o.s,z,id);}}
    for(const r in M.EXIT)for(const x of M.EXIT[r]){const d=red.ent[id],o=M.camino(M.esperas([x],false),e=>e.t===d,'n'+d,cx);if(o)for(const q of M.calles(o))suma(c,q,z,id);}
   }
   if(!hubo)sin.push(id);}}
 const num=o=>Object.fromEntries(Object.keys(o).sort((a,b)=>a.localeCompare(b,'es',{numeric:true})).map(k=>[k,Object.fromEntries(Object.entries(o[k]).map(([z,v])=>[z,v.size]))]));
 return{psn:n,calles:num(c),spots:num(s),sin};}"""
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':os.environ['PW_CHROME']} if os.environ.get('PW_CHROME') else {}))
    g=b.new_page(viewport={'width':1440,'height':900})
    g.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
    g.goto((R/'plataforma/index.html').as_uri());g.wait_for_function('window.__plat&&__plat.red')
    d=g.evaluate(JS);b.close()
sin=d.pop('sin')
(R/'data/uso_calles.json').write_text('{'+',\n'.join(json.dumps(k)+':'+json.dumps(v,ensure_ascii=False,separators=(',',':')) for k,v in d.items())+'}\n',encoding='utf-8')
print('PSN por zona:',d['psn'],'· sin ruta:',sin)
