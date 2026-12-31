/* v184: módulos de migración y filtros abiertos o cerrados, uno por uno o todos a la vez (los guarda window.CTRL, src/controles.js).
   Un pasillo de ventanilla tiene dos módulos: se puede cruzar mientras uno siga abierto. Con todo un control cerrado, la gente espera en la fila. */
import * as T from 'three';
import {X,Z,K} from './planta.js';
/* qué unidades atiende cada pasillo: k = 'EM:mig', i = su lugar en la fila */
export function unidades(k,i){const [g,t]=k.split(':');if(t==='filtro')return [g+'-fil-'+(i+1)];if(t!=='mig')return [];const [nv,mod]=g==='EM'?[19,37]:[17,33];
  return i>=nv?[g+'-bio-'+(i-nv+1)]:[2*i+1,2*i+2].filter(n=>n<=mod).map(n=>g+'-mod-'+n)}
export function creaControles(TR,letrero,S){
  const C=window.CTRL||null,FL=Object.entries(TR.filas).filter(([k])=>/:(mig|filtro)$/.test(k)),N=FL.reduce((a,[k,L])=>a+L.length,0);
  const inst=(g,m,n)=>{const x=new T.InstancedMesh(g,m,n);x.count=0;x.frustumCulled=false;S.add(x);return x};
  const barra=inst(new T.BoxGeometry(1,.07,.04),new T.MeshStandardMaterial({color:'#c62828',roughness:.6}),N*2),cartel=inst(new T.PlaneGeometry(.78,.26),new T.MeshBasicMaterial({map:letrero('CERRADO','#c62828','#fff',384,128),toneMapped:false}),N*3);
  let cerr={},firma='',visto=-1;const pas={},todo={},q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3();
  const pon=(M,u,v,y,g,w)=>{p.set(X(u),y,Z(v));q.setFromEuler(e.set(0,g,0));s.set(w,1,1);M.setMatrixAt(M.count++,m.compose(p,q,s))};
  function pinta(){barra.count=cartel.count=0;for(const [k,L] of FL){const fi=/filtro/.test(k);L.forEach((l,i)=>{const U=unidades(k,i),y=l.y;if(!U.some(x=>x in cerr))return;
      if(pas[k+i]){const d=fi?-1.55:-1.3;for(const h of [.62,1.02])pon(barra,...l.w(d),y+h,l.g,l.an);pon(cartel,...l.w(d-.06),y+1.3,l.g,1)}
      if(!fi&&!l.bio)U.forEach((x,j)=>{if(x in cerr)pon(cartel,...l.w(j*3-1.32,l.cab),y+1.55,l.g,1)})})}
    for(const x of [barra,cartel])x.instanceMatrix.needsUpdate=true}
  return {cerr:x=>x in cerr,motivo:x=>cerr[x]||'',pasillo:(k,i)=>!!pas[k+i],todo:k=>!!todo[k],desde:k=>todo[k]||0,unidades,
    abiertos:(k,f=()=>true)=>TR.filas[k].map((l,i)=>i).filter(i=>!pas[k+i]&&f(TR.filas[k][i],i)),
    /* t = minuto del día. Devuelve true si algo cambió */
    mira(t){if(!C)return false;const b=Math.floor(t);if(visto===b&&this.v===C.ver)return false;if(visto!==b&&parent!==window)parent.postMessage({termT:t},'*');visto=b;this.v=C.ver;const r=C.cerrados(C.dia0()+t*60),f=JSON.stringify(Object.entries(r).sort());if(f===firma)return false;firma=f;cerr=r;
      for(const [k,L] of FL){let n=0;L.forEach((l,i)=>{const c=pas[k+i]=unidades(k,i).every(x=>x in cerr);if(c)n++});if(n===L.length)todo[k]=todo[k]||t||.01;else delete todo[k]}pinta();return true}}}
