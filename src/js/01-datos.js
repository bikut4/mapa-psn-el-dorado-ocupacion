const PRISTINE={lang:document.documentElement.getAttribute('lang')||'es',head:document.head.innerHTML,body:document.body.innerHTML};
const CKEYS=['psn_v29_rules','psn_v31_twy','psn_v31_blds','psn_v30_pos','psn_layout_eldorado_v27_8','psn_v68_pref','psn_v76_per','psn_v76_per_v','psn_v76_per_f','psn_v88_mant','psn_v83_ga','psn_v99_hang','psn_v121_spots','psn_v125_ops','psn_v132_plreg','psn_v128_textos','psn_v133_notam','psn_v133_notam_ubi','psn_v133_notam_hist','psn_v165_carga','psn_v165_cols','psn_v176_locales'];
function __touch(){try{localStorage.setItem('psn_v30_ts',String(Date.now()));}catch(e){}}
function __snapshot(){let s='';try{for(const k of CKEYS)s+=k+'='+(localStorage.getItem(k)||'')+'\u0001';}catch(e){}return s;}
const EMB=/*EMB*//*@emb@*//*EMB_END*/;
window.__embState='none';
(function(){
  if(!EMB||!EMB.keys)return;
  try{
    const mine=__snapshot();
    let same=true;
    for(const k of CKEYS){if((localStorage.getItem(k)||'')!==(EMB.keys[k]||'')){same=false;break;}}
    if(same){window.__embState='same';return;}
    let has=false;for(const k of CKEYS)if(localStorage.getItem(k)){has=true;break;}
    const lt=+localStorage.getItem('psn_v30_ts')||0;
    if(!has||EMB.ts>=lt){
      for(const k in EMB.keys)localStorage.setItem(k,EMB.keys[k]);
      localStorage.setItem('psn_v30_ts',String(EMB.ts));
      window.__embState='applied';
    }else{
      window.__embState='conflict';window.__embMine=mine;
    }
  }catch(e){}
})();
const DATA=/*@reglas@*/;
const SCENARIOS=/*@escenarios@*/;

const $=id=>document.getElementById(id),P=DATA.positions,RULES=DATA.rules,IDS=Object.keys(P),CATS=['B','C','D','E','F'];
const SIZE={B:32,C:40,D:48,E:56,F:66};
