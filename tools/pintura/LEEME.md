# Foto del piso de la simulación (v158)

Se corren desde esta carpeta, en orden, con numpy, opencv y pillow, y con red a `serviciosgis.catastrobogota.gov.co`
(ortoimagen Bogotá 2025 de IDECA, 5 cm, CC BY 4.0). Dejan archivos grandes aquí: no los subas.

1. `n1.py` y `n2.py` bajan la foto a 25 y 8 cm (`baja.py`, `tes.json` = cuadros de detalle).
2. `limpia.py`, `e18.py` y `resto.py` borran los aviones, puentes y restos de ese día.
3. `sale.py` escribe `simulacion/piso/` y deja `n0.webp` e `ind.json`, que van juntos en `data/foto_piso.json`.
4. `red.py` son las vías internas, trazadas a mano (`red.json`, metros del mapa; a `data/vias_internas.json` van restando 3500 y 2150).
