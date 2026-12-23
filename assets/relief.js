/* Photo en relief. <div class="relief"><img src="img/hero.jpg" data-depth="img/hero_d.jpg" …></div>
   Le doigt, la souris et le défilement déplacent la caméra ; sans rien toucher, elle dérive lentement.
   On AVANCE dans l'image : element.relief = {avance:0..0.8, x:.5, y:.5} (x,y = point de fuite, en part du cadre), à faire varier avec le défilement.
   Sans WebGL, sans carte ou en « animations réduites », l'image normale reste. object-position de l'image est respecté. */
(()=>{const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;if(calme)return;
/* sans carte graphique (rendu logiciel) : une image sur douze, pour ne jamais figer la page */
const mou=(()=>{try{const g=document.createElement('canvas').getContext('webgl'),e=g.getExtension('WEBGL_debug_renderer_info');return /swiftshader|software|llvmpipe|basic render/i.test(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch(_){return false}})();window.rendu_logiciel=mou;let tic=0;
const V='attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0,1);}';
const F='precision highp float;varying vec2 u;uniform sampler2D a,b;uniform vec2 s,o,c,f;uniform float z,v;void main(){vec2 q=(u-.5)*z+.5;vec2 t=o+q*s;float d=texture2D(b,t).r;vec2 w=t,m=o+f*s;for(int i=0;i<6;i++){w=m+(t-m)*(1.-v*(.10+.62*d))-c*(d-.45)*s;d=mix(d,texture2D(b,w).r,.6);}gl_FragColor=texture2D(a,clamp(w,.001,.999));}';
document.querySelectorAll('.relief>img[data-depth]').forEach(im=>{const h=im.parentElement,force=+(h.dataset.force||.035);
const go=()=>{const cv=document.createElement('canvas'),g=cv.getContext('webgl',{antialias:false,alpha:false});if(!g)return;
const dm=new Image;dm.onload=()=>{const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);return x},P=g.createProgram();
g.attachShader(P,sh(35633,V));g.attachShader(P,sh(35632,F));g.linkProgram(P);if(!g.getProgramParameter(P,35714))return;g.useProgram(P);
g.bindBuffer(34962,g.createBuffer());g.bufferData(34962,new Float32Array([-1,-1,1,-1,-1,1,1,1]),35044);const l=g.getAttribLocation(P,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,5126,false,0,0);
const lim=Math.min(g.getParameter(3379),2048),src=i=>{if(Math.max(i.naturalWidth,i.naturalHeight)<=lim)return i;const k=lim/Math.max(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=i.naturalWidth*k;c.height=i.naturalHeight*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c};
[[im,0,'a'],[dm,1,'b']].forEach(([i,n,k])=>{g.activeTexture(33984+n);g.bindTexture(3553,g.createTexture());g.texParameteri(3553,10242,33071);g.texParameteri(3553,10243,33071);g.texParameteri(3553,10241,9729);g.texParameteri(3553,10240,9729);g.texImage2D(3553,0,6407,6407,5121,src(i));g.uniform1i(g.getUniformLocation(P,k),n)});
const U=n=>g.getUniformLocation(P,n),us=U('s'),uo=U('o'),uc=U('c'),uz=U('z'),uv=U('v'),uf=U('f');h.relief=h.relief||{avance:0,x:.5,y:.5};
Object.assign(cv.style,{position:'absolute',inset:0,width:'100%',height:'100%',opacity:0,transition:'opacity .5s'});cv.setAttribute('aria-hidden','true');im.after(cv);
let W,H,vu=true,tx=0,ty=0,x=0,y=0,t0=performance.now(),der=-9e9;
const taille=()=>{const r=h.getBoundingClientRect(),d=mou&&!window.rendu_net?.6:Math.min(devicePixelRatio||1,innerWidth<700?1.75:1.5);W=cv.width=Math.round(r.width*d);H=cv.height=Math.round(r.height*d);g.viewport(0,0,W,H);
const k=Math.max(W/im.naturalWidth,H/im.naturalHeight),sx=W/(im.naturalWidth*k),sy=H/(im.naturalHeight*k),[px,py]=getComputedStyle(im).objectPosition.split(' ').map(v=>parseFloat(v)/100);g.uniform2f(us,sx,sy);g.uniform2f(uo,(1-sx)*(isNaN(px)?.5:px),(1-sy)*(isNaN(py)?.5:py))};
new ResizeObserver(taille).observe(h);taille();new IntersectionObserver(e=>{vu=e[0].isIntersecting;if(vu)requestAnimationFrame(im_)}).observe(h);
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;der=performance.now()},{passive:true});
let en=false;function im_(){if(en)return;en=true;requestAnimationFrame(boucle)}
function boucle(n){if(!vu||document.hidden){en=false;return}if(mou&&++tic%12){requestAnimationFrame(boucle);return}const t=(n-t0)/1000,libre=n-der>1800,r=h.getBoundingClientRect(),df=Math.max(-1,Math.min(1,-r.top/(r.height||1)));
const cx=libre?Math.sin(t*.55):tx,cy=libre?Math.cos(t*.4)*.5:ty;x+=(cx-x)*.05;y+=(cy-y)*.05;const e=Math.min(1,t/2.2),av=1-Math.pow(1-e,3);
g.uniform1f(uv,h.relief.avance);g.uniform2f(uf,h.relief.x,h.relief.y);g.uniform2f(uc,x*force,(y*.6+df*1.4)*force);g.uniform1f(uz,1-force*2.2-(1-av)*.0-.05*av);g.drawArrays(5,0,4);requestAnimationFrame(boucle)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)im_()});im_();requestAnimationFrame(()=>cv.style.opacity=1)};dm.src=im.dataset.depth};
im.complete&&im.naturalWidth?go():im.addEventListener('load',go)})})();
