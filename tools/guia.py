# -*- coding: utf-8 -*-
"""v175: arma guia/index.html (guía para pasajeros), una aplicación aparte: src/guia/ + data/guia_plano.json.
El plano y los caminos salen del modelo de la terminal con tools/guia_plano.py."""
def arma(leer,cadena,est,txj):
    cod=(leer('src/locales.js')+leer('src/guia/red.js')+leer('src/guia/nombres.js')+leer('src/guia/plano.js')+leer('src/guia/camina.js')+leer('src/guia/tablero.js')+leer('src/guia/acompana.js')+leer('src/guia/guia.js'))
    a='/*@@PLANO@@*/null';assert cod.count(a)==1;cod=cod.replace(a,cadena(leer('data/guia_plano.json').strip()))
    h=leer('src/guia/guia.html')
    for a,b in (('/*@@ESTILO@@*/',est),('/*@@TEXTOS@@*/',txj),('/*@@CSS@@*/',leer('src/guia/guia.css')),('/*@@APP@@*/',cod)):
        assert h.count(a)==1,a;h=h.replace(a,b)
    return h
