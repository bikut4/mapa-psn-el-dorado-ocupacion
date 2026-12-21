/* ===== v96: manual de estilo visual =====
   Los colores, la letra y los tamaños se eligen en el menú de inicio (src/menu.html) y valen para
   todas las aplicaciones; src/estilo.js (va antes de todo el código) pone las variables.
   Dentro de cada sección solo queda el botón claro / oscuro (#temaFab). */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.ir-inicio');if(!a)return;e.preventDefault();irPagina('inicio','apariencia');});
