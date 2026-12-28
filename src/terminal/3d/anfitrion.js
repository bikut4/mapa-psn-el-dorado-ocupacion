/* v164: lo que hace falta para dibujar este modelo dentro de la simulación 3D (src/js/53a-sim-interior.js).
   MATRIZ pasa de las unidades de este modelo a los metros de la simulación (X = oriente, Z = sur). Sale de encajar el contorno de la
   Terminal 1 de planta.js con el de data/entorno.json: escala 1,0017, giro 37,44°, error medio de 0,8 m. */
import * as T from 'three';
import {K} from './planta.js';
const GIRO=[.795339,.608978],CORRE=[-.50995,-.37745],E=1/K; /* parte real e imaginaria del giro con su escala; desplazamiento */
export const MATRIZ=new T.Matrix4().set(
  GIRO[0]*E,0,-GIRO[1]*E,-396.6*GIRO[0]+123.3*GIRO[1]+CORRE[0],
  0,1,0,0,
  GIRO[1]*E,0,GIRO[0]*E,-396.6*GIRO[1]-123.3*GIRO[0]+CORRE[1],
  0,0,0,1);
export const aMundo=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(MATRIZ).toArray();
/* la imagen final (exposición, contraste y color) la hace la simulación, igual para todo. Sin HDR se aplica aquí la misma curva */
export const LUZ=.68;
export function exposicion(hdr){T.ShaderChunk.tonemapping_fragment=hdr?`gl_FragColor.rgb*=${LUZ};`:`{vec3 c=gl_FragColor.rgb*${LUZ};c=max(mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor.rgb=pow(clamp(c,0.,1.),vec3(1./2.2));}`}
