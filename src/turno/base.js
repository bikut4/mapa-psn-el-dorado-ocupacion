/* Centro de turno: lo mínimo que esperan los pedazos que vienen de src/js/ (ver tools/turno.py) */
const state={selected:[],scenarioAssign:{},model:null,cat:null,fz:'todas'};
function __touch(){}
const esGA=x=>!!x&&(x.op==='ga'||x.ga===true),gaCat=(x,c)=>catOf(x.m||x.modelo)||x.cat||c;
/* reglas del usuario, si las cambió en este equipo después de la última publicación */
try{const t=+localStorage.getItem('psn_v30_ts')||0,s=t>REG_TS&&JSON.parse(localStorage.getItem('psn_v29_rules')||'null');
  if(s&&Array.isArray(s.rules)){RULES.splice(0,RULES.length,...s.rules);for(const k in s.pos||{})if(P[k])Object.assign(P[k],s.pos[k]);}
  const q=JSON.parse(localStorage.getItem('psn_v30_pos')||'null');if(q&&q.geo){const V={65:8524,66:8586,67:8642,68:8697}; /* v150: las de la AIP */
    for(const k in q.geo)if(GEO.pos[k]&&isFinite(q.geo[k].x)&&q.geo[k].x!==V[k])Object.assign(GEO.pos[k],q.geo[k]);}
}catch(e){}
