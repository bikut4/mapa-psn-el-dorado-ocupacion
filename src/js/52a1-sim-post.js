/* ===================== v164: ACABADO DE LA IMAGEN DE LA SIMULACIÓN 3D =====================
   Con `hdr`, todo se dibuja en una imagen con más rango de luz (16 bits por color, con suavizado de bordes) y al final se le aplica una
   sola vez: sombra de contacto (donde se juntan dos cosas), resplandor de lo que brilla, contraste y color, y suavizado de lo que falta.
   Así el edificio y la gente (three.js) y la plataforma (52b) quedan con la misma luz.
   - `__post.empieza(W,H)` da la imagen donde se dibuja; `__post.termina(o)` la pasa a la pantalla.
   - Sin la extensión de color flotante queda el camino de antes: cada sombreador pone su contraste y se dibuja derecho en la pantalla. */
if(PAGINA==='sim')window.__post=(function(){
  const TACT=matchMedia('(pointer:coarse)').matches;
  let hdr=false;try{const c=document.createElement('canvas').getContext('webgl2');hdr=!!(c&&c.getExtension('EXT_color_buffer_float'));const l=c&&c.getExtension('WEBGL_lose_context');if(l)l.loseContext();}catch(e){}
  let gl,W=0,H=0,ms=0,F={},P={},va,NIV=TACT?1:2; /* NIV: 2 = todo; 1 = sin sombra de contacto; 0 = tampoco resplandor */
  const VS='#version 300 es\nlayout(location=0)in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}',CA='#version 300 es\nprecision highp float;in vec2 q;out vec4 o;';
  const DIST='uniform highp sampler2D Z;uniform vec2 nf;float dis(vec2 u){float z=texture(Z,u).r;return z>=1.?1e6:2.*nf.x*nf.y/(nf.y+nf.x-(z*2.-1.)*(nf.y-nf.x));}';
  const SH={
    /* sombra de contacto: mira alrededor de cada punto cuánto hay por delante de su plano */
    ao:CA+DIST+`uniform vec4 pr;uniform vec2 px;uniform float rad;vec3 pos(vec2 u){float d=dis(u);return vec3((u*2.-1.-pr.zw)*pr.xy*d,-d);}
void main(){vec3 p=pos(q);float d=-p.z;if(d>1500.){o=vec4(1.,0.,0.,1.);return;}
 vec3 a=pos(q+vec2(px.x,0.))-p,b=p-pos(q-vec2(px.x,0.)),c=pos(q+vec2(0.,px.y))-p,e=p-pos(q-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(e.z)?c:e;vec3 n=normalize(cross(dx,dy));
 float R=clamp(rad*(1.+d*.012),.35,6.),s=R/d/pr.y*.5,lim=.075;R*=min(1.,lim/s);s=min(s,lim);if(s<px.y*1.5){o=vec4(1.,d,0.,1.);return;}
 float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,t=0.;
 for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,w=g+float(i)*2.39996;vec2 u=q+vec2(cos(w)*pr.y/pr.x,sin(w))*s*sqrt(k);vec3 v=pos(u)-p;float l=length(v)+1e-4;t+=max(0.,dot(v/l,n)-.10-d*.00012)*smoothstep(R*1.4,R*.3,l);}
 float r=1.-t/14.*2.3;o=vec4(mix(clamp(r,0.,1.),1.,smoothstep(500.,1400.,d)),d,0.,1.);}`,
    bor:CA+`uniform sampler2D A;uniform vec2 px;void main(){vec2 c=texture(A,q).rg;float t=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 v=texture(A,q+(vec2(i,j)+.5)*px).rg;float k=exp(-abs(v.g-c.g)/(c.g*.02+.05));t+=v.r*k;w+=k;}o=vec4(w>0.?t/w:c.r,c.g,0.,1.);}`,
    baja:CA+`uniform sampler2D A;uniform vec2 px;uniform float uno;vec3 t(vec2 d){vec3 c=min(texture(A,q+d*px).rgb,vec3(40.));return uno>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}void main(){o=vec4(t(vec2(0.))*.25+(t(vec2(-1.,-1.))+t(vec2(1.,-1.))+t(vec2(-1.,1.))+t(vec2(1.,1.)))*.125+(t(vec2(-2.,0.))+t(vec2(2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625,1.);}`,
    sube:CA+`uniform sampler2D A;uniform vec2 px;void main(){vec3 c=texture(A,q).rgb*.25;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);c+=texture(A,q+d*px).rgb*.125;}for(int i=0;i<4;i++)c+=texture(A,q+vec2(i&1,i>>1)*2.*px-px).rgb*.0625;o=vec4(c,1.);}`,
    une:CA+`uniform sampler2D C,A,B;uniform float ka,kb,ex,seg;void main(){vec3 c=texture(C,q).rgb;if(ka>0.){float a=texture(A,q).r,l=max(c.r,max(c.g,c.b));c*=mix(mix(1.,a,ka),1.,smoothstep(1.2,3.,l));}if(kb>0.)c=mix(c,texture(B,q).rgb,kb);c*=ex;
 c=max(mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.12),0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 v=q-.5;c*=1.-dot(v,v)*.22;c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;o=vec4(c,dot(c,vec3(.299,.587,.114)));}`,
    /* bordes que el suavizado normal no alcanza (brillos y texturas) y un poco de nitidez */
    fin:CA+`uniform sampler2D A;uniform vec2 px;uniform float niti;void main(){vec4 m=texture(A,q);float a=texture(A,q+vec2(-1.,-1.)*px).a,b=texture(A,q+vec2(1.,-1.)*px).a,c=texture(A,q+vec2(-1.,1.)*px).a,d=texture(A,q+vec2(1.,1.)*px).a,lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));
 vec3 n1=texture(A,q+vec2(px.x,0.)).rgb,n2=texture(A,q-vec2(px.x,0.)).rgb,n3=texture(A,q+vec2(0.,px.y)).rgb,n4=texture(A,q-vec2(0.,px.y)).rgb;
 if(hi-lo<max(.055,hi*.12)){o=vec4(clamp(m.rgb+(m.rgb*4.-n1-n2-n3-n4)*niti,0.,1.),1.);return;}
 vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*px;
 vec3 x=.5*(texture(A,q+g*(1./3.-.5)).rgb+texture(A,q+g*(2./3.-.5)).rgb),y=x*.5+.25*(texture(A,q-g*.5).rgb+texture(A,q+g*.5).rgb);float l=dot(y,vec3(.299,.587,.114));o=vec4(l<lo||l>hi?x:y,1.);}`};
  function prog(f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k);}return{p,u};}
  const imagen=(w,h,i,f=gl.LINEAR)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,i,w,h);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;};
  const marco=(w,h,i,f)=>{const t=imagen(w,h,i,f),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,b,w,h};};
  function monta(g){gl=g;W=H=0;F={};if(!hdr)return;gl.getExtension('EXT_color_buffer_float');
    const s=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);ms=s&&s.length?Math.min(TACT?2:4,s[0]):0;
    for(const k in SH)P[k]=prog(SH[k]);va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);}
  function suelta(){for(const x of Object.values(F).flat()){if(!x)continue;if(x.t)gl.deleteTexture(x.t);if(x.b)gl.deleteFramebuffer(x.b);if(x.z)gl.deleteTexture(x.z);if(x.r)for(const r of x.r)gl.deleteRenderbuffer(r);}F={};}
  /* v170: en teléfono y tableta, 32 bits por punto en vez de 64 y dos muestras por borde (el último paso suaviza el resto) */
  const COL=()=>TACT?gl.R11F_G11F_B10F:gl.RGBA16F;
  function empieza(w,h){if(!hdr)return null;
    if(w!==W||h!==H){suelta();W=w;H=h;const b=gl.createFramebuffer(),r=[[COL(),gl.COLOR_ATTACHMENT0],[gl.DEPTH24_STENCIL8,gl.DEPTH_STENCIL_ATTACHMENT]].map(([f,a])=>{const x=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,x);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,f,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,x);return x;});gl.bindRenderbuffer(gl.RENDERBUFFER,null);F.m={b,r};
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)console.warn('Simulación 3D: la imagen de 16 bits no quedó completa.');
      F.c=marco(w,h,COL());F.c.z=imagen(w,h,gl.DEPTH24_STENCIL8,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,F.c.z,0);
      const w2=Math.max(1,w>>1),h2=Math.max(1,h>>1);if(!TACT){F.a=marco(w2,h2,gl.RG16F,gl.NEAREST);F.a2=marco(w2,h2,gl.RG16F);}
      F.B=[];for(let i=1;i<=6;i++){const x=w>>i,y=h>>i;if(x<4||y<4)break;F.B.push(marco(x,y,gl.R11F_G11F_B10F));}F.l=marco(w,h,gl.RGBA8);}
    return F.m.b;}
  /* o: n, f = planos de la cámara; tx, ty = tangentes; cx, cy = corrimiento del centro; noche; seg */
  function termina(o){if(!hdr)return;
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.disable(gl.SCISSOR_TEST);gl.depthMask(true);gl.colorMask(true,true,true,true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.m.b);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.c.b);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);if(NIV>1&&F.a)gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_STENCIL_ATTACHMENT]);
    gl.bindVertexArray(va);const T=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);},va1=(f,p)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.b:null);gl.viewport(0,0,f?f.w:W,f?f.h:H);gl.useProgram(p.p);},da=()=>gl.drawArrays(gl.TRIANGLES,0,3);
    const ao=NIV>1&&F.a;
    if(ao){let p=P.ao;va1(F.a,p);T(0,F.c.z);gl.uniform1i(p.u.Z,0);gl.uniform2f(p.u.nf,o.n,o.f);gl.uniform4f(p.u.pr,o.tx,o.ty,o.cx,o.cy);gl.uniform2f(p.u.px,1/F.a.w,1/F.a.h);gl.uniform1f(p.u.rad,o.rad||1.3);da();p=P.bor;va1(F.a2,p);T(0,F.a.t);gl.uniform1i(p.u.A,0);gl.uniform2f(p.u.px,1/F.a.w,1/F.a.h);da();}
    if(NIV>0){let a=F.c,p=P.baja;F.B.forEach((b,i)=>{va1(b,p);T(0,a.t);gl.uniform1i(p.u.A,0);gl.uniform2f(p.u.px,1/a.w,1/a.h);gl.uniform1f(p.u.uno,i?0:1);da();a=b;});p=P.sube;gl.enable(gl.BLEND);gl.blendColor(0,0,0,.62);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);for(let i=F.B.length-1;i>0;i--){va1(F.B[i-1],p);T(0,F.B[i].t);gl.uniform1i(p.u.A,0);gl.uniform2f(p.u.px,1/F.B[i].w,1/F.B[i].h);da();}gl.disable(gl.BLEND);}
    let p=P.une;va1(F.l,p);T(0,F.c.t);T(1,ao?F.a2.t:F.c.t);T(2,F.B[0].t);gl.uniform1i(p.u.C,0);gl.uniform1i(p.u.A,1);gl.uniform1i(p.u.B,2);gl.uniform1f(p.u.ka,ao?.85:0);gl.uniform1f(p.u.kb,NIV>0?.035+.075*(o.noche||0):0);gl.uniform1f(p.u.ex,o.ex||1);da();
    p=P.fin;va1(null,p);T(0,F.l.t);gl.uniform1i(p.u.A,0);gl.uniform2f(p.u.px,1/W,1/H);gl.uniform1f(p.u.niti,.10);da();
    gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);}
  return{hdr,monta,empieza,termina,TACT,get nivel(){return NIV;},set nivel(n){NIV=n;}};
})();
