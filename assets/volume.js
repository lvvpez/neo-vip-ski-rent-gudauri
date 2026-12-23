/* NEO VIP : petit moteur 3D maison (WebGL, aucune librairie). Le matériel est modelé dans atelier/modeles.py.
   Volume.charge() → promesse ; new Volume.Scene(canvas) → scène ; Volume.M = matrices. */
(function () {
  var Vol = window.Volume = {}, pret, D = Math.PI / 180;
  /* ---------- matrices (colonnes) ---------- */
  var M = Vol.M = {
    un: function () { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    x: function (a, b) { var o = new Array(16), i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return o; },
    t: function (x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
    e: function (x, y, z) { return [x, 0, 0, 0, 0, y === undefined ? x : y, 0, 0, 0, 0, z === undefined ? x : z, 0, 0, 0, 0, 1]; },
    rx: function (a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry: function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz: function (a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    de: function () { var o = arguments[0]; for (var i = 1; i < arguments.length; i++) o = M.x(o, arguments[i]); return o; },
    /* debout : la spatule en l'air, le dessus face à nous */
    debout: [-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    miroir: [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    pt: function (m, p) { var w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; }
  };
  function vers(o, c) { var z = nrm([o[0] - c[0], o[1] - c[1], o[2] - c[2]]), x = nrm([z[2], 0, -z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * o[0] + x[1] * o[1] + x[2] * o[2]), -(y[0] * o[0] + y[1] * o[1] + y[2] * o[2]), -(z[0] * o[0] + z[1] * o[1] + z[2] * o[2]), 1]; }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  /* ---------- lecture du fichier : écarts entre sommets, octets rangés par plan ---------- */
  Vol.charge = function (url) {
    return pret || (pret = fetch(url).then(function (r) { if (!r.ok) throw r.status; return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) {
      var d = new DataView(b), nj = d.getUint32(0, true), nv = d.getUint32(4, true), ni = d.getUint32(8, true), o = new Uint8Array(b), T = JSON.parse(new TextDecoder().decode(o.subarray(12, 12 + nj))), k = 12 + nj;
      var S = new ArrayBuffer(nv * 12), s16 = new Int16Array(S), s8 = new Uint8Array(S), I = new Uint16Array(ni), i, c, a, deb = {};
      Object.keys(T).forEach(function (n) { T[n].forEach(function (p) { deb[p[1]] = 1; }); });
      for (c = 0; c < 3; c++, k += 2 * nv) for (a = 0, i = 0; i < nv; i++) { if (deb[i]) a = 0; a = (a + (o[k + i] | o[k + nv + i] << 8)) << 16 >> 16; s16[i * 6 + c] = a; }
      for (c = 0; c < 6; c++, k += nv) for (a = 0, i = 0; i < nv; i++) { if (deb[i]) a = 0; a = a + o[k + i] & 255; s8[i * 12 + 6 + c] = a; }
      Object.keys(T).forEach(function (n) { T[n].forEach(function (p) { for (a = 0, i = p[3]; i < p[3] + p[4]; i++) { a = a + (o[k + i] | o[k + ni + i] << 8) & 65535; I[i] = a; } }); });
      return { T: T, S: S, I: I };
    }));
  };

  /* ---------- couleurs et matières : [rouge, vert, bleu, rugosité, métal, vernis] ---------- */
  function lin(h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return Math.pow(c, 2.2); }); }
  function mat(h, r, m, v) { return lin(h).concat([r, m || 0, v || 0]); }
  var E = '#0b1530', BL = '#1b49d1', NE = '#e2ff2b';
  function vif(m, k) { return [m[0] * k, m[1] * k, m[2] * k].concat(m.slice(3)); }
  Vol.matieres = {
    dessus: mat('#ffffff', .34, 0, 1), semelle: mat('#101a38', .30, 0, .5), carre: mat('#dfe6f2', .16, 1), chant: mat('#141d3a', .4, 0, .3),
    coque: mat('#f1f4fa', .30, 0, .75), tige: mat(BL, .30, 0, .8), chausson: mat('#131b34', .85), sangle: mat('#18213f', .5, 0, .2), levier: mat('#e9eef8', .22, .85), cran: mat('#aebad2', .3, .9), caout: mat('#0e1529', .62),
    neon: vif(mat(NE, .42, 0, .35), 1.12), accent: mat('#dfe6f2', .2, 1), fix: mat('#141c36', .38, 0, .5), fixclair: mat('#9fb0d2', .3, .75), fixblanc: mat('#f1f4fa', .34, 0, .6), fut: vif(mat(NE, .25, .1, .9), 1.05),
    corps: mat(BL, .62, 0, .12), semblanc: mat('#f3f6fb', .55), languette: mat('#17203c', .7), neige: mat('#ffffff', .9)
  };
  /* ---------- décors, dessinés en vraie grandeur (mètres) : x = travers, y = vers la spatule ---------- */
  function dessin(planche, niv) {
    var U = planche ? .152 : .068, a = planche ? -.77 : -.70, b = planche ? .77 : .86, W = planche ? 512 : 256, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'); g.setTransform(-W / (2 * U), 0, 0, H / (b - a), W / 2, -a * H / (b - a));
    var pav = function (f, y0, y1) { g.fillStyle = f; g.fillRect(-U, y0, 2 * U, y1 - y0); };
    var bar = function (f, y, h, pente, x0, x1) { x0 = x0 === undefined ? -U : x0; x1 = x1 === undefined ? U : x1; g.fillStyle = f; g.beginPath(); g.moveTo(x0, y - pente * (x1 - x0) / 2); g.lineTo(x1, y + pente * (x1 - x0) / 2); g.lineTo(x1, y + pente * (x1 - x0) / 2 + h); g.lineTo(x0, y - pente * (x1 - x0) / 2 + h); g.fill(); };
    /* // : deux barres penchées dans la longueur */
    var deux = function (f, y, L, e, ec, pen, x) { x = x || 0; [-1, 1].forEach(function (s) { g.fillStyle = f; g.beginPath(); var m = x + s * ec; g.moveTo(m - pen / 2 - e, y); g.lineTo(m - pen / 2 + e, y); g.lineTo(m + pen / 2 + e, y + L); g.lineTo(m + pen / 2 - e, y + L); g.fill(); }); };
    var deg = function (y0, y1, c0, c1) { var q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; };
    var trame = function (al, n) { g.fillStyle = 'rgba(255,255,255,' + al + ')'; for (var i = 0; i < n; i++) for (var j = 0; j < 12; j++) if ((i + j) % 2) g.fillRect(-U + j * U / 6, a + i * (b - a) / n, U / 6, (b - a) / n); };
    var P = planche ? .9 : 2.1, X = U * 2;
    if (niv === 0) {                     /* calme : aplat, un grand // */
      pav(planche ? BL : NE, a, b);
      var fo = planche ? NE : E, cl = '#ffffff';
      if (planche) { pav(deg(a, a + .5, '#0d2c9a', BL), a, a + .5); deux(fo, -.24, .52, .026, .040, .115); bar(cl, .47, .012, P); bar(cl, .50, .004, P); bar(cl, -.50, .012, P); bar(fo, .60, .30, P); bar(E, -1.0, .36, P); }
      else { bar(E, .335, .085, P); bar(E, .455, .085, P); bar(cl, .305, .010, P); bar(cl, .565, .010, P); pav(deg(-.70, -.36, E, 'rgba(11,21,48,0)'), -.70, -.36); bar(E, -.40, .03, P); bar(E, -.345, .012, P); }
    } else if (niv === 1) {              /* rythmé : // répétés */
      pav(planche ? NE : BL, a, b); var f1 = planche ? E : NE, f2 = planche ? BL : '#ffffff', n = planche ? 5 : 7, d = (b - a) / n, i;
      for (i = 0; i < n; i++) { var y = a + (i + .25) * d; bar(f1, y, d * .20, P); bar(i % 2 ? f2 : f1, y + d * .32, d * .20, P); bar(f2, y - d * .06, .006, P); }
      pav(deg(b - .22, b, 'rgba(255,255,255,0)', '#ffffff'), b - .22, b);
    } else {                             /* nerveux : éclats croisés sur trame */
      pav(E, a, b); trame(.035, planche ? 60 : 130); var h = 7, k = function () { h = (h * 16807) % 2147483647; return h / 2147483647; }, q, z;
      for (q = 0; q < (planche ? 26 : 30); q++) { z = a + k() * (b - a); g.fillStyle = [NE, NE, BL, '#ffffff', '#2f63ff'][Math.floor(k() * 5)]; var s = k() < .5 ? -1 : 1, x = -U * s, l = .05 + k() * .20, e = X * (.35 + k() * .8); g.beginPath(); g.moveTo(x, z); g.lineTo(x + s * e, z + l * .75); g.lineTo(x, z + .012 + l * .28); g.fill(); }
      bar(NE, b - .22, .035, P); bar(NE, b - .165, .035, P); bar('#fff', a + .16, .012, P);
    }
    return c;
  }

  /* ---------- nuanceurs ---------- */
  var VS = 'attribute vec3 p,n;attribute float a;attribute vec2 u;uniform mat4 M,V;uniform vec4 S,B;varying vec3 w,N;varying float ao;varying vec2 q;void main(){vec4 W=M*vec4(p*S.w*1.02397+S.xyz,1.);float h=max(0.,W.y-B.z)/B.w;W.xz+=B.xy*h*h;w=W.xyz;N=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;ao=a;q=u;gl_Position=V*W;}';
  var FS = ['#extension GL_OES_standard_derivatives:enable', 'precision highp float;varying vec3 w,N;varying float ao;varying vec2 q;uniform vec3 C,O,L;uniform vec3 R;uniform float st,al,tx,fl,ng,ras;uniform sampler2D T;',
    'vec3 ciel(vec3 d,float r){float k=.06+r*.55;',
    /* dehors : neige dessous, bleu dessus, soleil */
    'vec3 a=mix(vec3(.60,.72,.95),vec3(.86,.93,1.05),smoothstep(-.6,.02,d.y));a=mix(a,vec3(.16,.34,.78),smoothstep(-.02-k*.3,.35+k,d.y));a=mix(a,vec3(.05,.13,.40),smoothstep(.4,1.,d.y));a+=vec3(1.,.95,.85)*pow(max(dot(d,L),0.),mix(700.,5.,sqrt(r)))*mix(9.,.55,sqrt(r));',
    /* studio : nuit bleue, plafond lumineux, et deux barres // qui glissent dans les reflets */
    'vec3 b=mix(vec3(.030,.055,.16),vec3(.02,.03,.075),d.y*.5+.5);float s=d.x*.95-d.y*.28;float e=k*.35;float z=smoothstep(-.10-k,.15,d.z);b+=vec3(1.,1.02,.92)*z*2.2*(smoothstep(.10+e,.10-e,abs(s+.30))+smoothstep(.10+e,.10-e,abs(s-.04)))*(1.-.55*r)*smoothstep(.98,.6,abs(d.y));b+=vec3(.95,1.,1.1)*smoothstep(.55-k,.9,d.y)*1.7*(1.-.4*r);b+=vec3(.16,.34,1.)*smoothstep(.45-k,.95,-d.z)*1.5+vec3(.10,.2,.6)*smoothstep(.5-k,1.,abs(d.x))*.9;',
    'return mix(a,b,st);}',
    'void main(){if(ras>.5&&w.y<.004*sin(w.x*70.)+.003*sin(w.x*160.+1.))discard;vec3 n=normalize(N),v=normalize(O-w);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);vec3 c=C;float r=R.x;if(tx>.5){c*=pow(texture2D(T,q).rgb,vec3(2.2));vec3 dx=dFdx(w),dy=dFdy(w);vec2 a=dFdx(q),b=dFdy(q);vec3 g=(dx*b.y-dy*a.y)*sign(a.x*b.y-a.y*b.x);float l=length(g);if(l>1e-9)n=normalize(n+g/l*(q.x-.5)*.62);}',
    'float d=dot(n,L),A=ao*ao*.55+ao*.45;vec3 hau=mix(vec3(.38,.56,1.02),vec3(.30,.36,.62),st),bas=mix(vec3(.62,.74,1.),vec3(.07,.10,.26),st),sol=mix(vec3(1.95,1.80,1.52),vec3(1.75,1.75,1.70),st);',
    'if(ng>1.5){gl_FragColor=vec4(C,1.)*al*smoothstep(0.,1.,q.x)*q.x;return;}if(ng>.5){vec3 g=vec3(.50,.65,.93)*(.62+.38*n.y)+vec3(.62,.60,.56)*max(d,0.);gl_FragColor=vec4(pow(clamp(g*C,0.,1.),vec3(.4545)),1.)*al*smoothstep(0.,.75,q.x);return;}',
    'float om=smoothstep(-.12,.9,d);om=mix(max(d,0.),om,.45);vec3 E=mix(bas,hau,n.y*.5+.5)*A+sol*om*mix(1.,A,.6)*.62;float fre=pow(1.-max(dot(n,v),0.),5.);vec3 rf=reflect(-v,n);float so=smoothstep(.0,.6,ao);',
    'vec3 f0=mix(vec3(.04),c,R.y);vec3 x=c*(1.-R.y)*E*.78+ciel(rf,r)*(f0+(1.-f0)*fre*(1.-r*.75))*so;x+=ciel(rf,.05)*(.035+.75*fre)*R.z*so*.85;',
    'x+=c*max(0.,min(c.r,c.g)-c.b)*mix(.62,.42,st)*(.45+.55*A);x*=fl;x=x*(1.+x*.10)/(1.+x*.36);x=clamp(x,0.,1.);gl_FragColor=vec4(pow(x,vec3(.4545)),1.)*al;}'].join('\n');
  var VO = 'attribute vec3 p;uniform mat4 M,V;uniform vec4 S,B;uniform vec3 L;void main(){vec4 W=M*vec4(p*S.w*1.02397+S.xyz,1.);float h=max(0.,W.y-B.z)/B.w;W.xz+=B.xy*h*h;W.y=max(W.y,0.);W.xyz-=L*(W.y/L.y);W.y=.001;gl_Position=V*W;}', FO = 'precision mediump float;uniform vec4 C;void main(){gl_FragColor=vec4(C.rgb*C.a,C.a);}';
  /* poudre : x = temps depuis l'impact ; grains qui retombent, et nuages mous */
  var VP = 'attribute vec4 g;uniform mat4 V;uniform vec4 P;uniform vec3 F;varying float o;varying vec3 e;void main(){float t=P.w,m=step(.84,g.w)*(1.-F.z),a=g.x*6.283,s=mix(.35+1.5*g.y*g.y,.25+.5*g.y,m)*F.x,k=1.-exp(-t*mix(1.6,3.2,m));vec3 q=P.xyz+vec3(cos(a)*s,0.,sin(a)*s*.7)*k*.62;float h=mix(1.2+2.3*g.z,.35+.5*g.z,m)*F.x;q.y+=max(-.02,h*t*mix(1.,.45,m)-mix(3.6,.35,m)*t*t);gl_Position=V*vec4(q,1.);float r=mix(.006+.015*g.z*g.y,.13+.46*(1.-exp(-t*3.))*(.5+g.z),m);gl_PointSize=min(F.y*r/gl_Position.w*F.x,340.);e=vec3(g.x*37.,g.y*37.,m);o=mix(1.,.34,m)*smoothstep(mix(1.05,1.5,m),.25,t/(.55+.55*g.z))*smoothstep(0.,.03,t);}',
    FN = 'precision mediump float;uniform vec3 C;varying float o;varying vec3 e;float h(vec2 p){return fract(sin(dot(p,vec2(12.7,78.2)))*437.5);}float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}void main(){vec2 d=gl_PointCoord-.5;float l=length(d),a=smoothstep(.5,.05,l)*o;vec3 c=C;if(e.z>.5){vec2 p=d*5.+e.xy;float n=b(p)*.55+b(p*2.3)*.3+b(p*5.1)*.15;a=smoothstep(.5,.0,l+(.5-n)*.42)*smoothstep(.5,.38,l)*o*(.35+n);c=mix(C*vec3(.80,.88,.99),C,clamp(.75-d.y*1.4+(n-.5)*.9,0.,1.));}gl_FragColor=vec4(c*a,a);}',
    FP = 'precision mediump float;uniform vec3 C;varying float o;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(d))*o;gl_FragColor=vec4(C*a,a);}';

  var VF = 'attribute vec4 g;uniform vec4 P;varying float o;void main(){float v=.35+g.w;vec2 q=fract(vec2(g.x+P.x*.035*v+.02*sin(P.x*.7+g.z*20.)+P.z*v,g.y-P.x*.05*v+P.w*v));gl_Position=vec4(q.x*2.2-1.1,q.y*2.2-1.1,0.,1.);gl_PointSize=P.y*(1.4+4.5*g.w*g.w*g.w);o=.25+.5*g.z;}';
  Vol.Scene = function (cv, B) {
    var g = cv.getContext('webgl', { alpha: true, antialias: !window.rendu_logiciel || !!window.rendu_net || !!Vol.garde, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: !!Vol.garde }); if (!g) throw 'webgl';
    g.getExtension('OES_standard_derivatives'); var an = g.getExtension('EXT_texture_filter_anisotropic');
    function prog(v, f, at) { var P = g.createProgram(); [[35633, v], [35632, f]].forEach(function (s) { var x = g.createShader(s[0]); g.shaderSource(x, s[1]); g.compileShader(x); if (!g.getShaderParameter(x, 35713)) throw g.getShaderInfoLog(x); g.attachShader(P, x); }); at.forEach(function (n, i) { g.bindAttribLocation(P, i, n); }); g.linkProgram(P); if (!g.getProgramParameter(P, 35714)) throw g.getProgramInfoLog(P); var U = {}, i, n = g.getProgramParameter(P, 35718); for (i = 0; i < n; i++) { var a = g.getActiveUniform(P, i).name; U[a] = g.getUniformLocation(P, a); } return { P: P, U: U }; }
    var A = prog(VS, FS, ['p', 'n', 'a', 'u']), Om = prog(VO, FO, ['p']), Po = prog(VP, FN, ['g']), Fl = prog(VF, FP, ['g']);
    var vb = g.createBuffer(), ib = g.createBuffer(), gb = g.createBuffer(), NG = innerWidth < 700 ? 260 : 460;
    g.bindBuffer(34962, vb); g.bufferData(34962, B.S, 35044); g.bindBuffer(34963, ib); g.bufferData(34963, B.I, 35044);
    var gr = new Float32Array(NG * 4), h = 11; for (var i = 0; i < gr.length; i++) { h = (h * 16807) % 2147483647; gr[i] = h / 2147483647; } g.bindBuffer(34962, gb); g.bufferData(34962, gr, 35044);
    var tex = {}, s = this; s.g = g; s.cv = cv; s.T = B.T;
    function texture(p, n) { var k = (p ? 'p' : 's') + n; if (tex[k]) return tex[k]; var t = tex[k] = g.createTexture(); g.bindTexture(3553, t); g.pixelStorei(37440, false); g.texImage2D(3553, 0, 6408, 6408, 5121, dessin(p, n)); g.generateMipmap(3553); g.texParameteri(3553, 10241, 9987); g.texParameteri(3553, 10242, 33071); g.texParameteri(3553, 10243, 33071); if (an) g.texParameterf(3553, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
    s.prepare = function () { [0, 1, 2, 3, 4, 5].forEach(function (n) { setTimeout(function () { texture(n % 2, n >> 1); }, n * 140); }); };
    s.taille = function (dpr) { var w = cv.clientWidth, h = cv.clientHeight; s.W = w; s.H = h; var x = Math.round(w * dpr), y = Math.round(h * dpr); if (cv.width !== x || cv.height !== y) { cv.width = x; cv.height = y; } g.viewport(0, 0, x, y); };
    /* caméra : `large` = hauteur visible en mètres au point visé ; dx, dy = où ce point tombe à l'écran (−1…1) */
    s.camera = function (o) {
      var f = (o.fov || 22) * D, dist = o.haut / (2 * Math.tan(f / 2)), cp = Math.cos(o.tangage), oe = [o.vise[0] + Math.sin(o.lacet) * cp * dist, o.vise[1] + Math.sin(o.tangage) * dist, o.vise[2] + Math.cos(o.lacet) * cp * dist], t = 1 / Math.tan(f / 2), n = dist * .15, l = dist * 4, as = cv.width / cv.height;
      s.oeil = oe; s.V = M.x([t / as, 0, 0, 0, 0, t, 0, 0, -(o.dx || 0), -(o.dy || 0), (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0], vers(oe, o.vise)); s.t = t;
    };
    s.debut = function () { g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(17664); g.enable(2929); g.depthFunc(515); g.enable(3042); g.blendFunc(1, 771); };
    function lie(n) { g.bindBuffer(34962, vb); g.bindBuffer(34963, ib); for (var i = 0; i < 4; i++) i < n ? g.enableVertexAttribArray(i) : g.disableVertexAttribArray(i); }
    function pointe(d, n) { var o = d * 12; g.vertexAttribPointer(0, 3, 5122, true, 12, o); if (n > 1) { g.vertexAttribPointer(1, 3, 5120, true, 12, o + 6); g.vertexAttribPointer(2, 1, 5121, true, 12, o + 9); g.vertexAttribPointer(3, 2, 5121, true, 12, o + 10); } }
    /* objets : [{n:nom, m:matrice, b:[flexion x, z, y0, hauteur], d:niveau du décor, p:planche, c:{matière:…}, a:opacité, e:éclat}] */
    var ZB = [0, 0, 0, 1];
    s.objets = function (L, o) {
      g.useProgram(A.P); lie(4); g.uniformMatrix4fv(A.U.V, false, s.V); g.uniform3fv(A.U.O, s.oeil); g.uniform3fv(A.U.L, nrm(o.soleil)); g.uniform1f(A.U.st, o.studio || 0); g.uniform1f(A.U.ras, o.ras ? 1 : 0); g.uniform1i(A.U.T, 0); g.uniform1f(A.U.ng, 0); g.activeTexture(33984);
      L.forEach(function (x) {
        g.uniformMatrix4fv(A.U.M, false, x.m); g.uniform4fv(A.U.B, x.b || ZB); g.uniform1f(A.U.al, x.a === undefined ? 1 : x.a); g.uniform1f(A.U.fl, x.e || 1);
        (s.T[x.n + ((o.leger || window.rendu_logiciel && !window.rendu_net) ? '~' : '')] || s.T[x.n]).forEach(function (p) { var c = (x.c && x.c[p[0]]) || Vol.matieres[p[0]], t = p[0] === 'dessus'; g.uniform1f(A.U.tx, t ? 1 : 0); if (t) g.bindTexture(3553, texture(x.n === 'planche', x.d || 0)); g.uniform3f(A.U.C, c[0], c[1], c[2]); g.uniform3f(A.U.R, c[3], c[4], c[5]); g.uniform4f(A.U.S, p[5][0], p[5][1], p[5][2], p[6]); pointe(p[1], 4); g.drawElements(4, p[4], 5123, p[3] * 2); });
      });
    };
    s.ombres = function (L, o) {
      var n = window.rendu_logiciel && !window.rendu_net ? 2 : o.n || 4, e = o.flou === undefined ? .05 : o.flou, so = nrm(o.soleil), k; g.useProgram(Om.P); lie(1); g.uniformMatrix4fv(Om.U.V, false, s.V); g.uniform4fv(Om.U.C, o.teinte); g.disable(2929); g.enable(2960); g.stencilOp(7680, 7680, 7681); g.stencilMask(255);
      for (k = 0; k < n; k++) { g.stencilFunc(517, k + 1, 255); var a = k / n * 6.283; g.uniform3f(Om.U.L, so[0] + Math.cos(a) * e, so[1], so[2] + Math.sin(a) * e);
        L.forEach(function (x) { if (x.o === 0) return; g.uniformMatrix4fv(Om.U.M, false, x.m); g.uniform4fv(Om.U.B, x.b || ZB); (s.T[x.n + '_o'] || s.T[x.n]).forEach(function (p) { if (/carre|chant/.test(p[0])) return; g.uniform4f(Om.U.S, p[5][0], p[5][1], p[5][2], p[6]); pointe(p[1], 1); g.drawElements(4, p[4], 5123, p[3] * 2); }); }); }
      g.disable(2960); g.enable(2929);
    };
    /* bosses de neige au pied du matériel : [x, z, rayon x, hauteur, rayon z, opacité] */
    s.neige = function (L, o) {
      g.useProgram(A.P); lie(4); g.uniform1f(A.U.ng, o.contact ? 2 : 1); g.uniform1f(A.U.ras, 0); if (o.contact) g.depthMask(false); g.uniform3fv(A.U.L, nrm(o.soleil)); g.uniform3fv(A.U.C, o.neige || [1, 1, 1]); g.uniform1f(A.U.tx, 0); g.uniform4fv(A.U.B, ZB); g.uniformMatrix4fv(A.U.V, false, s.V); var p = s.T.bosse[0]; pointe(p[1], 4); g.uniform4f(A.U.S, p[5][0], p[5][1], p[5][2], p[6]);
      L.forEach(function (b) { g.uniform1f(A.U.al, b[5]); g.uniformMatrix4fv(A.U.M, false, M.de(M.t(b[0], -.004, b[1]), M.ry(b[0] * 9), M.e(b[2], b[3], b[4]))); g.drawElements(4, p[4], 5123, p[3] * 2); }); g.depthMask(true);
    };
    /* gerbes : [{p:[x,y,z], t:secondes depuis l'impact, f:force}] */
    s.gerbes = function (L, c, sec) {
      L = L.filter(function (b) { return b.t > 0 && b.t < 1.7; }); if (!L.length) return; g.useProgram(Po.P); g.bindBuffer(34962, gb); for (var i = 0; i < 4; i++) i ? g.disableVertexAttribArray(i) : g.enableVertexAttribArray(i); g.vertexAttribPointer(0, 4, 5126, false, 16, 0); g.uniformMatrix4fv(Po.U.V, false, s.V); g.uniform3fv(Po.U.C, c || [.97, .985, 1]); g.depthMask(false);
      L.forEach(function (b) { g.uniform4f(Po.U.P, b.p[0], b.p[1], b.p[2], b.t); g.uniform3f(Po.U.F, b.f || 1, cv.height * s.t * .5, sec ? 1 : 0); g.drawArrays(0, 0, NG); }); g.depthMask(true);
    };
    /* neige légère dans l'air */
    s.flocons = function (t, dpr, mx, my) { g.useProgram(Fl.P); g.bindBuffer(34962, gb); for (var i = 0; i < 4; i++) i ? g.disableVertexAttribArray(i) : g.enableVertexAttribArray(i); g.vertexAttribPointer(0, 4, 5126, false, 16, 0); g.uniform4f(Fl.U.P, t, dpr, -mx * .02, my * .02); g.uniform3f(Fl.U.C, 1, 1, 1); g.disable(2929); g.drawArrays(0, 0, Math.min(NG, innerWidth < 700 ? 60 : 130)); g.enable(2929); };
    /* un point du décor → pixels de la page dans le canvas */
    s.ecran = function (p) { var q = M.pt(s.V, p); return [(q[0] * .5 + .5) * s.W, (.5 - q[1] * .5) * s.H, q[2]]; };
  };
  /* ---------- assemblages ---------- */
  Vol.HS = .0255; /* dessus du ski au patin */
  Vol.skiMonte = function (m, o) { o = o || {}; var h = M.x(m, M.t(0, Vol.HS, 0)); return [{ n: 'ski', m: m, d: o.d, b: o.b }, { n: 'fix_rail', m: h, b: o.b }, { n: 'fix_avant', m: h, b: o.b }, { n: 'fix_talon', m: M.de(h, M.t(0, .02, -.215), M.rx((o.ouvert || 0) * .62), M.t(0, -.02, .215)), b: o.b }]; };
  Vol.plancheMontee = function (m, o) { o = o || {}; var h = M.x(m, M.t(0, .0135, 0)), f = function (z, a) { return { n: 'fix_snow', m: M.de(h, M.t(0, 0, z), M.ry(a), M.t(0, 0, .02)), b: o.b }; }; return [{ n: 'planche', m: m, d: o.d, b: o.b }, f(.265, 72 * D), f(-.265, 100 * D)]; };
})();
