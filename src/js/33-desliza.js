/* v93: mientras se desplaza un menú, body.desliza quita el desenfoque del fondo (ver styles.css).
   Se escucha en captura porque el evento scroll no sube; es pasivo y no hace trabajo por cuadro. */
(function(){
  let t=0, on=false;
  document.addEventListener('scroll', function(e){
    if(e.target===document||e.target===document.documentElement) return;
    if(!on){ on=true; document.body.classList.add('desliza'); }
    clearTimeout(t);
    t=setTimeout(function(){ on=false; document.body.classList.remove('desliza'); }, 180);
  }, {capture:true, passive:true});
})();
