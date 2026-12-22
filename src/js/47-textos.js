/* ===== v128: «🔤 Editar textos» en el Menú: toca un texto en pantalla y lo cambias ===== */
{
  const l=$('modoLista'),ini=l&&l.querySelector('[data-m="inicio"]');
  if(ini){const b=document.createElement('button');b.type='button';b.id='edTextos';b.title='Cambiar los textos que ves en pantalla';b.setAttribute('role','menuitem');
    b.innerHTML='🔤<span class="mlbl"> Editar textos</span>';
    b.onclick=()=>{$('modoRow').classList.remove('abierto');$('modoTog').setAttribute('aria-expanded','false');TXT.tocar(true);};ini.before(b);}
}
