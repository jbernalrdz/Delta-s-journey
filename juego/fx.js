// Capa gráfica en WebGL2: luz por pixel, sombras, reflejos, partículas y brillo.
// Recibe la escena ya calculada por game.js; no conoce las reglas del juego.
function makeFX(cv) {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const ML = 14, L = 28.284; // luces máximas · lado de una casilla en unidades de mundo
  const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
`;
  const VS = HEAD + `in vec2 a; uniform vec2 P[4]; uniform vec4 UV; uniform vec2 C, S; uniform vec3 K; out vec2 uv, pos, q;
void main(){ q=a; pos=mix(mix(P[0],P[1],a.x),mix(P[3],P[2],a.x),a.y); uv=UV.xy+a*UV.zw; vec2 s=(pos-K.xy)*K.z+K.xy+S; gl_Position=vec4(s.x/C.x*2.-1.,1.-s.y/C.y*2.,0.,1.); }`;
  const LIT = `uniform int N; uniform vec4 LP[${ML}]; uniform vec3 LC[${ML}]; uniform vec3 AMB; uniform vec2 DV; uniform sampler2D sh; uniform vec2 RES;
const vec3 CAM=vec3(.6124,.6124,.5);
vec3 lit(vec3 p, vec3 n, float gloss, vec4 s, out vec3 spec){ vec3 o=AMB*(.72+.28*n.z); spec=vec3(0.);
 for(int i=0;i<N;i++){ vec3 d=LP[i].xyz-p; float r=LP[i].w, D=length(d), k=clamp(1.-D*D/(r*r),0.,1.); if(k<=0.) continue; d/=max(D,1.); float m=i<4?1.-s[i]:1.;
  k=k*k/(1.+5.*D*D/(r*r)); o+=LC[i]*k*m*clamp(dot(n,d)*.82+.18,0.,1.); vec3 h=normalize(d+CAM); spec+=LC[i]*k*m*pow(max(dot(n,h),0.),42.)*gloss; } return o; }
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y); }`;
  const F = {
    room: LIT + `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t,d,ro; uniform vec4 G,CO; uniform vec2 CB,EX; uniform float T;
// Cosmos de la fase 2: nebulosa y estrellas del color del jefe sobre el escenario oscurecido. m: cuánto se ve (fondo o piso)
float nb(vec2 q){ return ns(q)*.54+ns(q*2.1+7.)*.29+ns(q*4.6+3.)*.17; }
float es(vec2 p, float c, float um){ vec2 g=floor(p/c), f=mod(p,c); float h=hs(g*.37+c), k=hs(g*.91+3.); vec2 o=floor(vec2(hs(g+5.),hs(g+9.))*(c-2.)); return step(um,h)*step(o.x,f.x)*step(f.x,o.x+.99)*step(o.y,f.y)*step(f.y,o.y+.99)*(.45+.55*sin(T*(1.5+k*3.)+k*40.)); }
vec3 cosmo(vec3 c, vec2 px, float m){ if(CO.a<.01) return c; vec2 v=px-G.xy, q=v/vec2(78.,58.); float t=T*.045;
 vec2 r=vec2(ns(q*1.1+vec2(t,-t*.6)),ns(q*1.1+vec2(-t*.7,t)+4.)); float n=nb(q+r*2.2+vec2(t*.6,-t)), f=nb(q*1.7-r*1.6+vec2(-t,t*.5)+11.);
 float neb=smoothstep(.42,.78,n), fil=pow(max(1.-abs(f*2.-1.),0.),7.)*smoothstep(.35,.6,n), cer=exp(-dot((px-CB)/vec2(74.,58.),(px-CB)/vec2(74.,58.)));
 vec3 hondo=mix(CO.rgb*CO.rgb*.05,vec3(.01,.008,.035),.6), luz=CO.rgb*(neb*.075+fil*.17+cer*.1)+vec3(.9,.95,1.)*pow(neb*fil,2.)*.12;
 float s=es(px,9.,.8)+es(px+31.,17.,.55)*1.5; luz+=mix(vec3(1.),CO.rgb,.35)*max(s,0.)*.75;
 return mix(c,c*mix(.2,.15,m)+hondo*m+luz*mix(.35,1.,m),CO.a); }
void main(){ ivec2 sz=textureSize(t,0), c=ivec2(floor(uv*vec2(sz))); vec4 a=texelFetch(t,c,0), i=texelFetch(d,c,0); vec3 alb=pow(a.rgb,vec3(2.2));
 float z=i.r*255.; int id=int(i.g*4.+.5); vec2 px=vec2(c)+.5; float A=(px.x-G.x)/20., B=(px.y+z-G.y)/10.; vec2 w=vec2(A+B,B-A)*.5; vec3 p=vec3(w*${L},z*1.155);
 vec3 n=id==0?vec3(0,0,1):id==1?vec3(0,1,0):id==2?vec3(1,0,0):CAM;
 float em=i.b;
 vec3 lx=texelFetch(t,min(c+ivec2(1,0),sz-1),0).rgb-a.rgb, ly=texelFetch(t,min(c+ivec2(0,1),sz-1),0).rgb-a.rgb; float bx=dot(lx,vec3(.33)), by=dot(ly,vec3(.33));
 n=normalize(n-vec3(.7071,-.7071,0.)*bx*1.3+vec3(-.3536,-.3536,.866)*by*1.3);
 float wet=0.; if(id==4){ if(G.w>0.){ vec3 le=pow(textureLod(ro,uv,1.3).rgb,vec3(2.2)), av=pow(textureLod(ro,uv,5.).rgb,vec3(2.2)); alb=mix(mix(alb,le,.55),av,.12); alb*=EX.x*mix(1.,EX.y,smoothstep(.12,.6,max(alb.r,max(alb.g,alb.b)))); } o=vec4(cosmo(alb*(G.w>0.?.92:1.05*min(DV.x,1.6)),px,1.),1.); return; } if(id==0&&z<1.){ float f=ns(w*.55+3.7)*.65+ns(w*1.7)*.35; wet=smoothstep(.5,.62,f)*min(1.,G.z); alb*=1.-.45*wet; n=normalize(mix(n,vec3(0,0,1),wet)); n.xy+=wet*.05*vec2(sin(T*1.7+w.x*9.),cos(T*1.3+w.y*8.)); n=normalize(n); }
 vec3 sp; vec4 s=texture(sh,gl_FragCoord.xy/RES); if(id!=0||z>1.) s*=.0; vec3 li=lit(p,n,id==0?.18+wet*1.3:.12,s,sp); if(G.w>0.) { float so=max(max(s.r,s.g),max(s.b,s.a)); li=(vec3(.6)*(1.-.68*so)+li*.42*mix(1.,EX.y,.6))*EX.x; }
 o=vec4(cosmo(alb*li+sp*.5+alb*em*DV.y*(1.25+.3*sin(T*7.+w.x*3.)),px,.0)+alb*(li-.6)*CO.a*.22*step(.5,G.w),1.); }`,
    sprite: LIT + `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t; uniform vec4 FT; uniform float flip,hit,mode,T; uniform vec4 tint,CO; uniform vec2 tx,RS; uniform sampler2D ro;
// Color del escenario alrededor de un punto (l: qué tan difuso); en la fase 2 va oscurecido y con el color del jefe
vec3 en(vec2 p, float l){ vec3 c=pow(textureLod(ro,clamp(p/RS,.02,.98),l).rgb,vec3(2.2)); return mix(c,c*.3+CO.rgb*.09,CO.a); }
void main(){ vec4 c=texture(t,uv); if(mode>3.5){ o=vec4(0.,0.,0.,smoothstep(.05,.75,textureLod(t,uv,2.).a)*tint.a*(.55+.45*q.y)); return; } if(mode>2.5){ float f=q.y; c=texture(t,uv+vec2(sin(pos.y*.5+T*3.)*tx.x*1.5,0.)); o=vec4(pow(c.rgb/max(c.a,.01),vec3(2.2))*1.1*tint.rgb,1.)*c.a*tint.a*smoothstep(.62,1.,f); return; }
 if(mode>1.5){ o=vec4(tint.rgb*tint.a*c.a,0.); return; } if(mode>.5){ o=vec4(pow(c.rgb,vec3(2.2))*tint.rgb*tint.a,0.); return; }
 if(c.a<.02||(tint.a<1.&&hs(floor(uv/tx/3.))>tint.a)) discard; vec3 s=c.rgb/c.a; float mx=max(s.r,max(s.g,s.b));
 float al=textureLod(t,uv-vec2(tx.x*9.,0.),3.).a, ar=textureLod(t,uv+vec2(tx.x*9.,0.),3.).a, au=textureLod(t,uv-vec2(0.,tx.y*9.),3.).a, ad=textureLod(t,uv+vec2(0.,tx.y*9.),3.).a;
 const vec3 W=vec3(.33); float l0=dot(textureLod(t,uv-vec2(tx.x*2.,0.),1.).rgb,W)-dot(textureLod(t,uv+vec2(tx.x*2.,0.),1.).rgb,W), l1=dot(textureLod(t,uv-vec2(0.,tx.y*2.),1.).rgb,W)-dot(textureLod(t,uv+vec2(0.,tx.y*2.),1.).rgb,W);
 vec2 e=vec2(ar-al,ad-au), g=vec2(-e.x*flip,e.y)*1.5+vec2(l0*flip,-l1)*.75; vec3 nn=normalize(vec3(g,.62));
 vec3 n=normalize(vec3(.7071,-.7071,0.)*nn.x+vec3(-.3536,-.3536,.866)*nn.y+CAM*nn.z);
 vec2 b=FT.zw; float dx=(pos.x-FT.x)*.354; vec3 p=vec3(b+vec2(dx,-dx)+9.,max(0.,FT.y-pos.y)*.5775);
 vec3 sp; vec3 li=lit(p,n,.35,vec4(0.),sp); vec3 alb=pow(s,vec3(2.2)); float rim=pow(max(1.-nn.z,0.),2.5);
 float gl=smoothstep(.12,.32,s.b-s.r)*smoothstep(.72,.95,mx)+smoothstep(.3,.45,s.g-s.r)*smoothstep(.55,.75,mx)+smoothstep(.3,.5,min(s.r,s.b)-s.g)*smoothstep(.7,.95,mx);
 // Dentro del lugar: tinte del ambiente, luz del fondo en los bordes, rebote del piso y pies en penumbra
 vec3 am=en(FT.xy-vec2(0.,70.),5.), fl=en(FT.xy+vec2(0.,10.),4.); vec3 tn=mix(vec3(1.),clamp(am/max(dot(am,vec3(.3,.5,.2)),.01),.35,1.9),.52-.24*CO.a);
 float bl=textureLod(t,uv-vec2(tx.x*3.5,0.),1.).a, br=textureLod(t,uv+vec2(tx.x*3.5,0.),1.).a, bu=textureLod(t,uv-vec2(0.,tx.y*3.5),1.).a, up=FT.y-pos.y;
 vec3 wr=en(pos-vec2(26.*flip,0.),3.)*(1.-bl)+en(pos+vec2(26.*flip,0.),3.)*(1.-br)+en(pos-vec2(0.,30.),3.)*(1.-bu); float pie=1.-smoothstep(-4.,54.,up);
 vec3 col=alb*(li*1.6+.42*pow(DV.x,.6))*tn*(1.-.42*pie)+wr*(.2-.08*CO.a)*(.04+1.5*alb+.25*mx*mx)+fl*alb*(1.-smoothstep(0.,110.,up))*max(0.,.35-nn.y)*.8+am*.012;
 o=vec4((col+sp*.3*mx+li*rim*.12*tn+alb*gl*2.2+vec3(1.)*hit*1.6)*c.a,c.a); o=clamp(o,0.,40.); }`,
    blob: `in vec2 uv,pos,q; out vec4 o; uniform vec4 tint; uniform float mode,T;
void main(){ vec2 e=q*2.-1.; float r=length(e); if(mode>.5){ float k=pow(clamp(1.-r,0.,1.),2.2); o=vec4(tint.rgb*k*tint.a,0.); } else o=vec4(0.,0.,0.,(1.-smoothstep(.35,1.,r))*tint.a); }`,
    shadow: `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t; void main(){ o=vec4(textureLod(t,uv,2.).a*mix(.35,.92,q.y)); }`,
    bright: `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t; uniform vec2 tx; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=clamp(texture(t,uv+tx*vec2(i%2*2-1,i/2*2-1)).rgb,0.,9.); c*=.25; float m=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.85,1.9,m),1.); }`,
    blur: `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t; uniform vec2 tx; void main(){ vec3 c=texture(t,uv).rgb*.227; c+=(texture(t,uv+tx*1.385).rgb+texture(t,uv-tx*1.385).rgb)*.316+(texture(t,uv+tx*3.23).rgb+texture(t,uv-tx*3.23).rgb)*.0703; o=vec4(c,1.); }`,
    post: `in vec2 uv,pos,q; out vec4 o; uniform sampler2D t,b1,b2; uniform vec4 W[3]; uniform vec4 heat; uniform vec2 C; uniform float T,dim,flash,ca,calm;
void main(){ vec2 u=vec2(uv.x,uv.y), s=vec2(u.x,1.-u.y)*C, off=vec2(0.); float gl=0.;
 for(int i=0;i<3;i++){ vec2 d=s-W[i].xy; float r=length(d), k=r-W[i].z; float w=exp(-k*k/260.)*W[i].w; off+=d/max(r,1.)*w*13.; gl+=w; }
 vec2 h=(s-heat.xy)/heat.zw; float hk=exp(-dot(h,h))*(1.-calm); off+=hk*vec2(sin(s.y*.16-T*7.)*1.3,cos(s.x*.13+T*5.)*.8); u+=vec2(off.x,-off.y)/C;
 vec2 cc=(u-.5)*ca; vec3 c=vec3(texture(t,u+cc).r,texture(t,u).g,texture(t,u-cc).b); vec3 a=texture(b1,u).rgb, b=texture(b2,u).rgb; c=c*mix(1.,.5,dim)+a*.34+b*.26+gl*vec3(.12,.2,.32);
 float v=length((uv-.5)*vec2(.95,1.05)); c*=1.-smoothstep(.36,.86,v)*.72; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.16); c=mix(c,c*vec3(.94,.97,1.08)+vec3(.012,.006,.03),1.-g);
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/170.; o=vec4(mix(c,vec3(1.),flash),1.); }`,
  };
  const PVS = HEAD + `in vec2 p,k; in vec4 c; uniform vec2 C,S; uniform vec3 K; out vec4 v; out vec2 q; void main(){ v=c; q=k; vec2 s=(p-K.xy)*K.z+K.xy+S; gl_Position=vec4(s.x/C.x*2.-1.,1.-s.y/C.y*2.,0.,1.); }`;
  const PFS = `in vec4 v; in vec2 q; out vec4 o; uniform float mode; void main(){ if(mode>.5){ float k=1.-smoothstep(.1,1.,length(q)); o=vec4(v.rgb*v.a*k,v.a*k); } else o=vec4(v.rgb*v.a,0.); }`;
  const comp = (vs, fs) => {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, HEAD + fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x) }
    gl.bindAttribLocation(p, 0, vs === VS ? 'a' : 'p'); if (vs !== VS) { gl.bindAttribLocation(p, 1, 'k'); gl.bindAttribLocation(p, 2, 'c') } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i); u[n.name.replace('[0]', '')] = [gl.getUniformLocation(p, n.name), n.type] } return { p, u };
  };
  let PR; try { PR = Object.fromEntries(Object.entries(F).map(([k, s]) => [k, comp(VS, s)])); PR.part = comp(PVS, PFS) } catch (e) { console.warn('fx', e.message); return null }
  const qb = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const pb = gl.createBuffer(), pa = gl.createVertexArray(); gl.bindVertexArray(pa); gl.bindBuffer(gl.ARRAY_BUFFER, pb); for (const [i, n, o] of [[0, 2, 0], [1, 2, 8], [2, 4, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o) }
  let cur;
  const use = (n, o = {}) => { cur = PR[n]; gl.useProgram(cur.p); let unit = 0; for (const k in o) { const x = cur.u[k]; if (!x) continue; const [l, t] = x, v = o[k]; if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++) } else if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.INT) gl.uniform1i(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v) } };
  const quad = () => { gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) };
  const rect = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h];
  const tex = (src, near, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!mip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); const f = near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t };
  const target = (w, h, hdr) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); hdr && HDR ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h } };
  const into = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : cv.width, r ? r.h : cv.height) };
  const sheets = new Map(), sheet = im => { let t = sheets.get(im); if (!t) sheets.set(im, t = tex(im, 0, 1)); return t };
  let B = null, room = null, roomKey = null, q = 1, slowN = 0, lost = false; const parts = [], waves = [], flashes = [];
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true });

  function size(W, H, dpr) {
    const w = Math.max(2, Math.round(W * dpr * q)), h = Math.max(2, Math.round(H * dpr * q)); if (B && cv.width === w && cv.height === h) return;
    cv.width = w; cv.height = h; if (B) for (const k in B) { gl.deleteTexture(B[k].t); gl.deleteFramebuffer(B[k].f) }
    const d = n => [Math.max(1, w / n | 0), Math.max(1, h / n | 0)]; B = { sh: target(...d(3)), sc: target(w, h, 1), a: target(...d(4), 1), b: target(...d(4), 1), c: target(...d(10), 1), d: target(...d(10), 1) };
  }
  // ---- emisores. Posiciones en pixeles de pantalla sobre el piso; z es altura
  const add = (x, y, z, vx, vy, vz, life, size, col, o) => { if (parts.length < 640) parts.push({ x, y, z, vx, vy, vz, life, t: 0, s: size, col, g: 0, drag: 0, smoke: 0, ...o }) };
  const R = (a, b) => a + Math.random() * (b - a);
  const api = {
    // Libera la textura de una imagen que ya no se usa
    free(im) { const t = sheets.get(im); if (t) { gl.deleteTexture(t); sheets.delete(im) } },
    clear() { parts.length = waves.length = flashes.length = 0 },
    // Chispas que saltan, caen y rebotan en el piso
    sparks(x, y, z, n, col, dir = 0, pow = 1) { for (let i = 0; i < n; i++) { const a = R(-1.1, 1.1) + (dir < 0 ? Math.PI : 0), v = R(90, 420) * pow; add(x, y + R(-4, 4), z + R(-14, 14), Math.cos(a) * v, R(-60, 60) * pow, Math.sin(a) * v * .8 + R(40, 190), R(260, 780), R(2, 4.6), col, { g: 760, drag: 1.4, trail: 1 }) } },
    smoke(x, y, n, col = [.075, .07, .12], z = 3) { for (let i = 0; i < n; i++) add(x + R(-24, 24), y + R(-6, 6), z, R(-70, 70), R(-16, 16), R(10, 55), R(420, 900), R(14, 30), col, { smoke: R(.18, .36), drag: 2.6, grow: 2 }) },
    // Voluta de color que sube por encima de los personajes
    humo(x, y, z, col, s) { add(x, y, z, R(-45, 45), 0, R(45, 170), R(260, 620), R(9, 20) * s, col, { smoke: R(.45, .8), enc: 1, drag: 2, grow: 1.1 }) },
    ember(x, y, z, col, o) { add(x, y, z, R(-14, 14), R(-6, 6), R(28, 78), R(700, 1900), R(1.6, 3.2), col, { sway: 1, ...o }) },
    wave(x, y, pow = 1) { waves.push({ x, y, t: 0, pow }); if (waves.length > 3) waves.shift() },
    flash(x, y, z, col, r, ms) { flashes.push({ x, y, z, col, r, ms, t: 0 }); if (flashes.length > 4) flashes.shift() },
    get quality() { return q },
    render(s) {
      if (lost || gl.isContextLost()) return false; const { W, H, dt, T, room: rm } = s; size(W, H, s.dpr);
      // Baja la resolución solo si el equipo no aguanta
      if (s.real > 26) { if (++slowN > 50 && q > .6 && !api.lock) { q = Math.max(.6, q - .2); slowN = 0 } } else if (slowN > 0) slowN -= .5;
      if (roomKey !== rm) { if (room) { gl.deleteTexture(room.t); gl.deleteTexture(room.d); gl.deleteTexture(room.e) } room = { t: tex(rm.raw, 1), d: tex(rm.data, 1), e: tex(rm.raw, 0, 1) }; roomKey = rm }
      const toW = (x, y) => { const a = (x / 2 - rm.cx) / 20, b = (y / 2 - rm.cy) / 10; return [(a + b) / 2 * L, (b - a) / 2 * L] };
      for (const f of flashes) f.t += dt; for (let i = flashes.length; i--;) if (flashes[i].t > flashes[i].ms) flashes.splice(i, 1); for (const w of waves) w.t += dt; for (let i = waves.length; i--;) if (waves[i].t > 520) waves.splice(i, 1);
      // Luces: las 4 primeras proyectan sombra
      const fl = flashes.at(-1), G = []; const push = (x, y, z, col, k, r) => { if (G.length < ML) G.push({ x, y, z, col, k, r }) };
      const st = rm.lights.map((l, i) => ({ ...l, i })), key = st.filter(l => l.kind === 'horno' || l.kind === 'sol'), tor = st.filter(l => l.kind === 'antorcha' || l.kind === 'foco').sort((a, b) => Math.hypot(a.u, a.v) - Math.hypot(b.u, b.v)), oth = st.filter(l => l.kind === 'cristal'), flick = i => s.calm || st[i].kind === 'sol' ? 1 : 1 + .1 * Math.sin(T / 83 + i * 7) + .07 * Math.sin(T / 47 + i * 3) + .05 * Math.sin(T / 19 + i);
      const stat = l => push(l.u * L, l.v * L, l.z * 1.155, l.rgb, l.k * flick(l.i) * (l.kind === 'sol' ? s.dark : s.light), l.r); [key[0], tor[0], tor[1]].forEach(l => l ? stat(l) : push(0, 0, 0, [0, 0, 0], 0, 1));
      if (fl) { const [u, v] = toW(fl.x, fl.y); push(u, v, fl.z * .5775 + 12, fl.col, (1 - fl.t / fl.ms) ** 1.5 * 4.2, fl.r) } else push(0, 0, 0, [0, 0, 0], 0, 1);
      for (const l of s.lights) { const [u, v] = toW(l.x, l.y); push(u, v, l.z * .5775, l.col, l.k * Math.min(1.6, s.light), l.r) } tor.slice(2, 6).forEach(stat); oth.forEach(stat);
      const LP = new Float32Array(ML * 4), LC = new Float32Array(ML * 3); G.forEach((l, i) => { LP.set([l.x, l.y, l.z, l.r], i * 4); LC.set(l.col.map(c => c * l.k), i * 3) });
      const cam = { C: [W, H], S: s.shake, K: s.cam }, lights = { N: G.length, LP, LC, AMB: s.amb.map(v => v * s.dark), DV: [s.dark, s.light], sh: B.sh.t, RES: [cv.width, cv.height] };
      const full = { P: rect(0, 0, W, H), UV: [0, 1, 1, -1], C: [W, H], S: [0, 0], K: [0, 0, 1] };
      const uvOf = c => [c.f / c.n, 0, 1 / c.n, 1], body = c => c.flip < 0 ? [c.x + c.w / 2, c.y - c.h + 5 * c.s, c.x - c.w / 2, c.y - c.h + 5 * c.s, c.x - c.w / 2, c.y + 5 * c.s, c.x + c.w / 2, c.y + 5 * c.s] : rect(c.x - c.w / 2, c.y - c.h + 5 * c.s, c.w, c.h);

      // 1. Sombras de los personajes, un canal por luz
      into(B.sh); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = 0; i < 4; i++) if (G[i].k > .02) { gl.colorMask(i === 0, i === 1, i === 2, i === 3);
        for (const c of s.chars) if (c.sal > .5) { const [u, v] = toW(c.x, c.y), l = G[i]; let du = u - l.x, dv = v - l.y; const D = Math.hypot(du, dv) || 1; du /= D; dv /= D; const len = c.h * .5 * 1.155 * Math.min(1.25, D / Math.max(26, l.z)), sx = (a, b) => (a - b) / L * 40, sy = (a, b) => (a + b) / L * 20, tx = sx(du, dv) * len, ty = sy(du, dv) * len, hw = c.w * .36 / 2, wx = sx(-dv, du) * hw * .8, wy = sy(-dv, du) * hw * .8, sg = wx < 0 ? -1 : 1, ax = wx * sg * c.flip, ay = wy * sg * c.flip, y = c.y - 3 * c.s;
          use('shadow', { ...cam, P: [c.x - ax + tx, y - ay + ty, c.x + ax + tx, y + ay + ty, c.x + ax, y + ay, c.x - ax, y - ay], UV: uvOf(c), t: sheet(c.im) }); quad() } }
      gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD);

      // 2. Escena con luz
      into(B.sc); gl.disable(gl.BLEND); use('room', { ...cam, ...lights, P: rect(0, 0, rm.w * 2, rm.h * 2), UV: [0, 0, 1, 1], t: room.t, d: room.d, ro: room.e, G: [rm.cx, rm.cy, rm.wet, rm.fondo], CO: s.cosmo.col, CB: s.cosmo.xy, EX: s.ajuste, T: T / 1000 }); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); quad(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const { im, x, y, r, rot, a, col } of s.sigs) if (a > .02) { const P = []; for (let i = 0; i < 4; i++) { const n = rot + Math.PI / 4 + i * Math.PI / 2; P.push(x + Math.cos(n) * r * 1.414, y + Math.sin(n) * r * .707) } use('sprite', { ...cam, P, UV: [0, 0, 1, 1], t: sheet(im), mode: 1, tint: [...col, a], tx: [0, 0] }); quad() }
      for (const c of s.chars) { use('blob', { ...cam, P: rect(c.x - 92 * c.s, c.y - 38 * c.s, 184 * c.s, 68 * c.s), UV: [0, 0, 1, 1], tint: [0, 0, 0, (c.velo ? .2 : .5) * c.sal], mode: 0 }); quad() }
      const spr = (c, o) => { use('sprite', { ...cam, ...lights, ro: room.e, RS: [rm.w * 2, rm.h * 2], CO: s.cosmo.col, P: body(c), UV: uvOf(c), t: sheet(c.im), tx: [1 / c.im.width, 1 / c.im.height], FT: [c.x, c.y, ...toW(c.x, c.y)], flip: c.flip, hit: c.hit, mode: 0, T: T / 1000, tint: [1, 1, 1, c.sal], ...o }); quad() };
      // Sombra proyectada: la silueta acostada hacia el frente, porque la luz fuerte viene del fondo
      for (const c of s.chars) { const b = body(c), k = c.x < rm.cx * 2 ? -.5 : .55, x = k * c.h, y = .2 * c.h, u = uvOf(c), g = c.y - 2 * c.s; spr(c, { P: [b[0] + x, g + y, b[2] + x, g + y, b[4], g + 5 * c.s, b[6], g + 5 * c.s], UV: u, mode: 4, tint: [0, 0, 0, (c.velo ? .2 : .78) * c.sal] }) }
      // Sombra de contacto: la parte baja del dibujo, difusa y corrida hacia abajo, queda pegada a cada pie
      for (const c of s.chars) if (!c.velo) { const b = body(c), u = uvOf(c), y0 = b[1] + (b[5] - b[1]) * .74; for (const [d, a] of [[4, .8], [9, .5]]) spr(c, { P: [b[0], y0 + d * c.s, b[2], y0 + d * c.s, b[4], b[5] + d * c.s, b[6], b[7] + d * c.s], UV: [u[0], .74, u[2], .26], mode: 4, tint: [0, 0, 0, a * c.sal] }) }
      for (const c of s.chars) { const b = body(c), y = 2 * c.y + 4 * c.s; spr(c, { P: b.map((v, i) => i % 2 ? y - v : v), mode: 3, tint: [.75, .85, 1, (c.velo ? .25 : 1) * (.06 + .5 * rm.wet) * c.sal] }) }
      for (const l of st) { const r = l.halo; if (!r) continue; use('blob', { ...cam, P: rect(l.x * 2 - r, l.y * 2 - r, r * 2, r * 2), UV: [0, 0, 1, 1], tint: [...l.rgb, .16 * flick(l.i) * s.light], mode: 1 }); quad() }
      for (const l of s.lights) if (l.halo) { use('blob', { ...cam, P: rect(l.x - l.halo, l.y - l.z - l.halo, l.halo * 2, l.halo * 2), UV: [0, 0, 1, 1], tint: [...l.col, l.k * .1], mode: 1 }); quad() }
      const smoke = parts.filter(p => p.smoke), glow = parts.filter(p => !p.smoke); batch(smoke.filter(p => !p.enc), 1, cam, W);
      for (const c of s.chars) { for (const g of c.ghosts) spr({ ...c, x: g.x, y: g.y }, { mode: 2, tint: [...c.aura, g.a] }); if (c.glow > 0) for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) spr({ ...c, x: c.x + a, y: c.y + b }, { mode: 2, tint: [...c.aura, c.glow] }); if (c.velo) spr(c, { mode: 2, tint: [...c.aura, .24 + .07 * Math.sin(T / 210)] }); else spr(c) }
      batch(smoke.filter(p => p.enc), 1, cam, W);
      // 3. Halos, destellos y partículas suman luz
      for (const l of s.lights) if (l.core) for (const [k, a] of [[2.4, .7], [1, 3]]) { use('blob', { ...cam, P: rect(l.x - l.core * k, l.y - l.z - l.core * k, l.core * 2 * k, l.core * 2 * k), UV: [0, 0, 1, 1], tint: [...l.col.map(v => v * .8 + .3), a], mode: 1 }); quad() }
      for (const f of s.fx) { use('sprite', { ...cam, P: rect(f.x - f.z / 2, f.y - f.z / 2, f.z, f.z), UV: [f.n / 4, 0, .25, 1], t: sheet(f.im), mode: 1, tint: [1, 1, 1, 1.7], tx: [0, 0] }); quad() }
      batch(glow, 0, cam, W);
      for (let i = parts.length; i--;) { const p = parts[i], d = dt / 1000, k = Math.exp(-p.drag * d); p.t += dt; p.vz -= p.g * d; p.vx *= k; p.vy *= k; if (!p.g) p.vz *= k; p.x += (p.vx + (p.sway ? Math.sin(p.t / 260 + p.s * 9) * 16 : 0)) * d; p.y += p.vy * d; p.z += p.vz * d; if (p.z < 0 && p.g) { p.z = 0; p.vz *= -.42; p.vx *= .6; p.vy *= .6 } if (p.t > p.life) parts.splice(i, 1) }

      // 4. Brillo y acabado
      gl.disable(gl.BLEND); const pass = (to, from, n, tx) => { into(to); use(n, { ...full, t: from.t, tx }); quad() };
      const flipd = { UV: [0, 1, 1, -1] }; void flipd; pass(B.a, B.sc, 'bright', [1 / B.sc.w, 1 / B.sc.h]); pass(B.b, B.a, 'blur', [1 / B.a.w, 0]); pass(B.a, B.b, 'blur', [0, 1 / B.a.h]); pass(B.c, B.a, 'blur', [1.5 / B.c.w, 0]); pass(B.d, B.c, 'blur', [0, 1.5 / B.c.h]); pass(B.c, B.d, 'blur', [2.6 / B.c.w, 0]); pass(B.d, B.c, 'blur', [0, 2.6 / B.c.h]);
      const see = (x, y) => [(x - s.cam[0]) * s.cam[2] + s.cam[0] + s.shake[0], (y - s.cam[1]) * s.cam[2] + s.cam[1] + s.shake[1]], WV = new Float32Array(12); if (!s.calm) waves.forEach((w, i) => { const e = w.t / 520; WV.set([...see(w.x, w.y), (20 + 250 * (1 - (1 - e) ** 2)) * w.pow, (1 - e) * w.pow], i * 4) });
      const hz = key[0]?.kind === 'horno' ? see(key[0].x * 2, key[0].y * 2 - 40) : [-999, -999];
      into(null); use('post', { ...full, t: B.sc.t, b1: B.a.t, b2: B.d.t, W: WV, heat: [...hz, 60, 80], C: [W, H], T: T / 1000, dim: s.dim, flash: s.flash, ca: s.calm ? 0 : s.ca, calm: s.calm ? 1 : 0 }); quad(); return true;
    }
  };
  function batch(ps, mode, cam) {
    if (!ps.length) return; const d = new Float32Array(ps.length * 48); let o = 0; const Q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const p of ps) { const e = p.t / p.life, a = p.smoke ? p.smoke * Math.min(1, e * 6) * (1 - e) : Math.min(1, (1 - e) * 2.2), r = p.s * (p.grow ? 1 + e * p.grow : 1) * (p.smoke ? 1 : .5), x = p.x, y = p.y - p.z, sp = p.trail ? Math.hypot(p.vx, p.vz) : 0, st = p.trail ? 1 + sp / 85 : 1, cx = sp ? p.vx / sp : 1, sy = sp ? -p.vz / sp : 0; for (const [i, j] of Q) { const u = i * r * st, v = j * r; d.set([x + cx * u - sy * v, y + sy * u + cx * v, i, j, ...p.col, a], o); o += 8 } }
    use('part', { ...cam, mode }); gl.bindVertexArray(pa); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, ps.length * 6);
  }
  return api;
}
