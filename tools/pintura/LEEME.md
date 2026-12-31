# Foto del piso de la simulación (v158)

Se corren desde esta carpeta, en orden, con numpy, opencv y pillow, y con red a `serviciosgis.catastrobogota.gov.co`
(ortoimagen Bogotá 2025 de IDECA, 5 cm, CC BY 4.0). Dejan archivos grandes aquí: no los subas.

1. `n1.py` y `n2.py` bajan la foto a 25 y 8 cm (`baja.py`, `tes.json` = cuadros de detalle).
2. `limpia.py`, `e18.py` y `resto.py` borran los aviones, puentes y restos de ese día.
3. `sale.py` escribe `simulacion/piso/` y deja `n0.webp` e `ind.json`, que van juntos en `data/foto_piso.json`.
4. `red.py` son las vías internas, trazadas a mano (`red.json`, metros del mapa; a `data/vias_internas.json` van restando 3500 y 2150).
5. `puentes.py` arma `data/puentes.json` (v159): rotondas, brazos y buses, leídos a mano sobre la foto; usa `alin.py`, `vb.py` y
   `du.json` (contornos de T1 y de los brazos). La foto (`n2.npy`) sale del paso 1.
7. `resto_piso.py` (v171, después de `hangares_piso.py`) borra los aviones que quedaban en la zona militar, la policía y los hangares.
8. `limpio188/` (v188, después de todo lo anterior): quita equipos, puentes extendidos y manchas de las plataformas y vuelve a dibujar los martillos. Ya corrido; queda como registro. Trabaja con los cuadros `b` unidos en `b.npy` (12 puntos por metro): `lim2.py` por zona, `fin.py` para la zona A y `sale0.py` para guardar los cuadros. Los sitios marcados a mano están en `geo.py`.
6. `buses.py` borra los buses parqueados de la foto (v159) y vuelve a escribir solo esos cuadros de `simulacion/piso/`.
