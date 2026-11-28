/* App logic: routing, directions, renderer, interaction and UI. Needs data.js to load first. */
/* ===== 2. GRAPH: Dijkstra shortest path + data validation ===== */
const adj={};Object.keys(N).forEach(k=>adj[k]=[]);
E.forEach(([a,b])=>{if(!N[a]||!N[b])console.error('Bad edge',a,b);const d=dist(a,b);adj[a].push([b,d]);adj[b].push([a,d])});
(()=>{const seen=new Set(['gate']),q=['gate'];while(q.length)adj[q.pop()].forEach(([v])=>{if(!seen.has(v)){seen.add(v);q.push(v)}});
 Object.keys(N).forEach(k=>{if(!seen.has(k))console.warn('Unreachable node:',k)})})();
function path(s,t){if(!N[s]||!N[t])return null;const d={},pv={},todo=new Set(Object.keys(N));todo.forEach(k=>d[k]=1e9);d[s]=0;
 while(todo.size){let u=null;todo.forEach(k=>{if(u===null||d[k]<d[u])u=k});if(d[u]>=1e9)break;todo.delete(u);if(u===t)break;
  adj[u].forEach(([v,w])=>{if(d[u]+w<d[v]){d[v]=d[u]+w;pv[v]=u}})}
 if(d[t]>=1e9)return null;const p=[t];while(p[0]!==s)p.unshift(pv[p[0]]);return p}
/* ===== 3. DIRECTIONS: turn detection and leg merging ===== */
function turn(a,b,c){const[u,v]=[[a,b],[b,c]].map(([i,j])=>A(j).map((x,k)=>x-A(i)[k]));
 const g=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])/D;
 return Math.abs(g)<30?'':Math.abs(g)>150?'turn back':(g>0?'turn right':'turn left')+(Math.abs(g)>110?' (sharp)':'')}
function legsOf(p){const L=[];let c={n:[p[0]],t:'',d:0,pass:[]};
 for(let i=0;i<p.length-1;i++){c.d+=dist(p[i],p[i+1]);c.n.push(p[i+1]);const x=p[i+1],t2=i+2<p.length?turn(p[i],x,p[i+2]):null;
  if(t2===null)L.push(c);else if(t2){L.push(c);c={n:[x],t:t2,d:0,pass:[]}}else if(N[x][3]||x==='rb')c.pass.push(N[x][0])}
 return L}
/* ===== 4. RENDERER: one projection gives both the 2D (90 deg) and 3D view ===== */
const $=id=>document.getElementById(id),svg=$('map'),mq=matchMedia('(max-width:899px)');
const vp=document.createElementNS('http://www.w3.org/2000/svg','g');vp.id='vp';svg.appendChild(vp);
let W0=0,H0=0,raf=0;const size=()=>{W0=svg.clientWidth;H0=svg.clientHeight};
const sched=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}; // at most one redraw per frame
let SPD=80;const OP={lb:true,tr:true};const V={p:55,r:0,z:1,x:0,y:0};let act=-1,cur=null,anim=0;
const mk=(v,W,H)=>{const k=Math.min(W/235,H/235)*v.z,sp=Math.sin(v.p*D),cp=Math.cos(v.p*D),c=Math.cos(v.r*D),s=Math.sin(v.r*D);
 return{k,cp,c,s,f:(x,y,z=0)=>{const dx=x-CX,dy=y-CY,xr=dx*c-dy*s,yr=dx*s+dy*c;return[W/2+v.x+xr*k,H/2+v.y+(yr*sp-z*cp)*k,yr]}}};
const segd=(x,y,p,q)=>{const l=(q[0]-p[0])**2+(q[1]-p[1])**2,u=Math.max(0,Math.min(1,((x-p[0])*(q[0]-p[0])+(y-p[1])*(q[1]-p[1]))/l));return Math.hypot(x-p[0]-u*(q[0]-p[0]),y-p[1]-u*(q[1]-p[1]))};
const inR=(x,y,b,m)=>x>b.x0-m&&x<b.x1+m&&y>b.y0-m&&y<b.y1+m;
const TR=[];E.forEach(([a,b])=>{const p=A(a),q=A(b),l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=-(q[1]-p[1])/l,ny=(q[0]-p[0])/l;
 for(let d=6;d<l-4;d+=12)for(const g of[-1,1]){const x=p[0]+(q[0]-p[0])*d/l+nx*g*7.5,y=p[1]+(q[1]-p[1])*d/l+ny*g*7.5;
  if(x<0||y<0||x>235||y>207||B.some(b=>inR(x,y,b,3))||F.some(b=>inR(x,y,b,2))||E.some(([c,e])=>segd(x,y,A(c),A(e))<6)||TR.some(z=>Math.hypot(z[0]-x,z[1]-y)<6)||Math.hypot(x-A('rb')[0],y-A('rb')[1])<13)continue;TR.push([x,y])}});
const JN=Object.keys(N).filter(n=>adj[n].length>1); // junction nodes, computed once
function draw(){
 const W=W0||svg.clientWidth,H=H0||svg.clientHeight,{k,cp,c,s,f:pr}=mk(V,W,H);
 const f=q=>q.map(a=>{const r=pr(...a);return r[0].toFixed(1)+','+r[1].toFixed(1)}).join(' ');
 const poly=(q,cls,st='')=>`<polygon class="${cls}" points="${f(q)}" style="${st}"/>`;
 const rect=(b,z=0)=>[[b.x0,b.y0,z],[b.x1,b.y0,z],[b.x1,b.y1,z],[b.x0,b.y1,z]];
 const disc=(x,y,r,cls,n=14)=>poly(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),0]),cls);
 let h=poly([[-60,-60],[300,-60],[300,270],[-60,270]],'ground');
 F.forEach(a=>h+=poly(rect(a),a.c,'stroke:#0002;stroke-width:.8'));
 const quad=(a,b,w,cls)=>{const[p,q]=[A(a),A(b)],l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=-(q[1]-p[1])/l*w,ny=(q[0]-p[0])/l*w;
  return poly([[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny],[p[0]-nx,p[1]-ny]],cls)};
 const[rx,ry]=A('rb'),J=JN;
 // roads are merged into three <path> elements (casing, surface, lane dashes) instead of ~100 shapes
 const pd=q=>{const t=q.map(a=>pr(...a));let s2=0;for(let i=0;i<t.length;i++){const a=t[i],b=t[(i+1)%t.length];s2+=a[0]*b[1]-b[0]*a[1]}
  if(s2<0)t.reverse();return 'M'+t.map(a=>a[0].toFixed(1)+','+a[1].toFixed(1)).join(' ')+'Z'}; // same winding so overlaps merge
 const qp=(a,b,w)=>{const[p,q]=[A(a),A(b)],l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=-(q[1]-p[1])/l*w,ny=(q[0]-p[0])/l*w;
  return [[p[0]+nx,p[1]+ny,0],[q[0]+nx,q[1]+ny,0],[q[0]-nx,q[1]-ny,0],[p[0]-nx,p[1]-ny,0]]};
 const dp=(x,y,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n),0]);
 let cs='',rd='',ln='';
 E.forEach(([a,b])=>{cs+=pd(qp(a,b,4.6));rd+=pd(qp(a,b,3.7));ln+='M'+f([[...A(a),.05]])+'L'+f([[...A(b),.05]])});
 J.forEach(n=>{cs+=pd(dp(...A(n),4.6,10));rd+=pd(dp(...A(n),3.7,10))});
 cs+=pd(dp(rx,ry,11.5,24));rd+=pd(dp(rx,ry,10.2,24));
 h+=`<path class="casing" d="${cs}"/><path class="road" d="${rd}"/><path fill="none" style="stroke:var(--casing);stroke-width:.7;stroke-dasharray:2 3;opacity:.8" d="${ln}"/>`+disc(rx,ry,6,'lawn',24);
 
  const{s:S,t:T,p}=cur||{};
 const line=(ids,st,cls='')=>`<polyline class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="${st}" points="${f(ids.map(n=>[...A(n),.4]))}"/>`;
 if(p&&p.length>1){h+=line(p,'stroke:#fff;stroke-width:10')+line(p,'stroke:#2f6df6;stroke-width:6.5')+line(p,'stroke:#fff;stroke-width:2.4','rt-flow');
  if(act>=0)h+=line(cur.legs[act].n,'stroke:#f59e0b;stroke-width:8.5');
  (cur.legs||[]).forEach((g,i)=>{if(!i)return;const q=pr(...A(g.n[0]),.4);h+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="9.5" fill="${i===act?'#f59e0b':'#fff'}" stroke="#2f6df6" stroke-width="3"/><text x="${q[0].toFixed(1)}" y="${(q[1]+3.8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#12202c">${i+1}</text>`})}
 B.forEach(b=>{const z=b.z,o=(x,y)=>[x+z*.35,y+z*.5,0];h+=poly([o(b.x0,b.y0),o(b.x1,b.y0),o(b.x1,b.y1),o(b.x0,b.y1)],'','fill:#0003')});
 const items=B.map(b=>({d:pr((b.x0+b.x1)/2,(b.y0+b.y1)/2)[2],b})).concat(OP.tr?TR.map(q=>({d:pr(q[0],q[1])[2],q})):[]);
 items.sort((u,v)=>u.d-v.d).forEach(it=>{
  if(it.q){const a=pr(it.q[0],it.q[1],5);h+=`<circle class="tree" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" r="${(3.6*k).toFixed(1)}"/>`;return}
  const b=it.b,hl=b.z,C=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]],NR=[[0,-1],[1,0],[0,1],[-1,0]],sel=b.id===S?'#12966b':b.id===T?'#e5484d':'';
  if(cp>.03)for(let i=0;i<4;i++){const[nx,ny]=NR[i];if(nx*s+ny*c<=0)continue;const a=C[i],e=C[(i+1)%4],l=Math.max(0,-nx*.6-ny*.8);
   h+=poly([[...a,0],[...e,0],[...e,hl],[...a,hl]],'',`fill:hsl(${b.hue} 33% ${36+28*l}%);stroke:hsl(${b.hue} 33% 26%);stroke-width:.5`);
   const lp=t=>[a[0]+(e[0]-a[0])*t,a[1]+(e[1]-a[1])*t],w0=lp(.08),w1=lp(.92);
   h+=poly([[...w0,hl*.28],[...w1,hl*.28],[...w1,hl*.74],[...w0,hl*.74]],'',`fill:hsl(205 50% ${20+22*l}%);opacity:.6`)}
  h+=poly(C.map(a=>[...a,hl]),'',`fill:hsl(${b.hue} 40% 90%);stroke:${sel||'hsl('+b.hue+' 38% 35%)'};stroke-width:${sel?3:.8}`);
  h+=poly([[b.x0+1.6,b.y0+1.6],[b.x1-1.6,b.y0+1.6],[b.x1-1.6,b.y1-1.6],[b.x0+1.6,b.y1-1.6]].map(a=>[...a,hl+.3]),'',`fill:hsl(${b.hue} 36% 82%)`)});
 [[S,'#12966b','A'],[T,'#e5484d','B']].forEach(([n,col,l])=>{if(!n)return;const[x,y]=A(n),a=pr(x,y,BZ[n]||0);
  h+=`<g style="pointer-events:none">${l==='B'?`<ellipse class="pulse" cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" rx="16" ry="${(8+8*Math.sin(V.p*D)).toFixed(1)}"/>`:''}<ellipse cx="${a[0].toFixed(1)}" cy="${a[1].toFixed(1)}" rx="8" ry="3.5" fill="#0005"/><g transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)})"><path d="M0 0C-5 -10 -15 -17 -15 -29A15 15 0 1 1 15 -29C15 -17 5 -10 0 0Z" fill="${col}" stroke="#fff" stroke-width="2.5"/><circle cy="-29" r="9" fill="#fff"/><text y="-25" text-anchor="middle" font-size="12" font-weight="800" fill="${col}">${l}</text></g></g>`});
 const pill=(id,t,[X,Y],dy,tail)=>{const hu=HB[id]??215,w=t.replace(/&amp;/g,'&').length*6.9+36,y=Y+dy;
 return `<g data-id="${id}">${tail?`<polygon points="${X-5},${y+6} ${X+5},${y+6} ${X},${y+13}" fill="#fff"/>`:''}<rect x="${X-w/2}" y="${y-12.5}" width="${w}" height="21" rx="10.5" fill="#0002"/><rect x="${X-w/2}" y="${y-14}" width="${w}" height="21" rx="10.5" fill="#fff" stroke="#0f1c2818"/><circle cx="${X-w/2+12}" cy="${y-3.5}" r="4.5" fill="hsl(${hu} 70% 50%)"/><text x="${X+6}" y="${y+1}" text-anchor="middle" font-size="11" font-weight="800" fill="#16293a" style="pointer-events:none">${t}</text></g>`};
 const placed=[],hit=(x,y,w)=>placed.some(r=>Math.abs(r[0]-x)<(r[2]+w)/2+4&&Math.abs(r[1]-y)<25);
 const lab=(o,dys,tail)=>{const w=o.l.replace(/&amp;/g,'&').length*6.9+36;
  for(const dy of dys){const cy=o.p[1]+dy-4;if(o.k===2||!hit(o.p[0],cy,w)){placed.push([o.p[0],cy,w]);return pill(o.id,o.l,o.p.slice(0,2),dy,tail&&dy===dys[0])}}return ''};
 const LB=[...B.map(b=>({id:b.id,l:b.l,t:cp>.03,p:pr((b.x0+b.x1)/2,(b.y0+b.y1)/2,b.z+(cp>.03?2:0))})),...F.map(a=>({id:a.id,l:a.l,t:false,p:pr((a.x0+a.x1)/2,(a.y0+a.y1)/2,0)})),...LM.map(([id,l])=>({id:'',l,t:false,p:pr(...A(id),0)})),{id:'gate',l:'Main Gate',t:false,p:pr(...A('gate'),0)}];
 LB.forEach(o=>o.k=(o.id===S||o.id===T)?2:o.id==='gate'?1:0);
 if(OP.lb||true)LB.sort((a,b)=>b.k-a.k||b.p[2]-a.p[2]).forEach(o=>{if(!OP.lb&&o.k<1)return;if((o.id==='gen'||o.id==='sec')&&V.z<1.5&&o.k<2)return;
  h+=lab(o,o.k===2?[26]:o.id==='gate'?[26]:o.t?[-8,22,-32]:[5,29,-19],o.t&&o.k<2)});
 vp.innerHTML=h;vp.removeAttribute('transform')}
function go(t,ms=450){cancelAnimationFrame(anim);const a={...V},dr=t.r===undefined?0:((t.r-a.r+540)%360)-180,t0=performance.now();
 (function st(n){const u=Math.min(1,(n-t0)/ms),e=u*u*(3-2*u);for(const q of['p','z','x','y'])if(t[q]!==undefined)V[q]=a[q]+(t[q]-a[q])*e;
  if(t.r!==undefined)V.r=(a.r+dr*e+360)%360;draw();if(u<1)anim=requestAnimationFrame(st)})(t0)}
function fit(ids){ // frame the whole route inside the free area between the search card and the sheet
 if(!cur||!cur.p)return go({x:0,y:0,z:1});
 const W=svg.clientWidth,H=svg.clientHeight,m=mq.matches,top=m?200:40,bot=m?$('sheet').offsetHeight+40:40;
 const pr=mk({p:V.p,r:V.r,z:1,x:0,y:0},W,H),pts=(ids||cur.p).map(n=>pr.f(...A(n),BZ[n]||0)),xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),aw=W-(m?70:140),ah=H-top-bot;
 const z=Math.max(.8,Math.min(3,aw/Math.max(70,x1-x0),ah/Math.max(70,y1-y0))),cx=(x0+x1)/2,cy=(y0+y1)/2;
 go({z,x:W/2-W/2-(cx-W/2)*z,y:top+ah/2-H/2-(cy-H/2)*z})}
/* ===== 5. INTERACTION: pan, pinch, wheel, tap a building ===== */
const clampZ=z=>Math.min(4,Math.max(.6,z));
$('m3').onclick=()=>{const on=V.p<89;$('m3').textContent=on?'2D':'3D';$('m3').setAttribute('aria-pressed',!on);go({p:on?90:55,r:on?0:V.r});setTimeout(fit,470)};
$('rt').onclick=()=>{go({r:V.r+45});setTimeout(fit,470)};
$('zi').onclick=()=>go({z:clampZ(V.z*1.3)},200);$('zo').onclick=()=>go({z:clampZ(V.z/1.3)},200);
// Gestures move the already-drawn map with an SVG transform (no rebuild per event);
// the real redraw happens once, when the gesture ends.
const G={tx:0,ty:0,zf:1,d0:0};let commitT=0;
const applyG=()=>{const ox=(W0||svg.clientWidth)/2+V.x,oy=(H0||svg.clientHeight)/2+V.y;
 vp.setAttribute('transform',`translate(${G.tx} ${G.ty}) translate(${ox} ${oy}) scale(${G.zf}) translate(${-ox} ${-oy})`)};
const commit=()=>{clearTimeout(commitT);if(G.tx||G.ty||G.zf!==1){V.x+=G.tx;V.y+=G.ty;V.z=clampZ(V.z*G.zf);G.tx=G.ty=0;G.zf=1;draw()}svg.classList.remove('busy')};
svg.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);svg.classList.add('busy');G.zf=clampZ(V.z*G.zf*(e.deltaY<0?1.1:.9))/V.z;applyG();clearTimeout(commitT);commitT=setTimeout(commit,150)},{passive:false});
const ptr=new Map();let tap=null,mv=0;
const pinch=()=>{const q=[...ptr.values()];return Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1])};
svg.addEventListener('pointerdown',e=>{cancelAnimationFrame(anim);commit();svg.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
 const g=e.target.closest('[data-id]');tap=ptr.size===1&&g?g.dataset.id:null;mv=0;svg.classList.add('busy');if(ptr.size===2)G.d0=pinch()});
svg.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
 if(ptr.size===1){G.tx+=e.clientX-o[0];G.ty+=e.clientY-o[1];mv+=Math.abs(e.clientX-o[0])+Math.abs(e.clientY-o[1])}
 else if(ptr.size===2&&G.d0>0){const d=pinch();G.zf=clampZ(V.z*G.zf*d/G.d0)/V.z;G.d0=d;mv=99}
 applyG()});
['pointerup','pointercancel'].forEach(t=>svg.addEventListener(t,e=>{const was=ptr.size;ptr.delete(e.pointerId);
 if(t==='pointerup'&&was===1&&tap&&mv<8&&tap!==$('to').value){G.tx=G.ty=0;G.zf=1;svg.classList.remove('busy');$('to').value=tap;update();return}
 commit();if(ptr.size===1)G.d0=0}));
new ResizeObserver(()=>{size();sched()}).observe(svg);
/* ===== 6. UI ===== */
const sheet=$('sheet'),sel=Object.keys(N).filter(k=>N[k][3]);
['from','to'].forEach(id=>{$(id).innerHTML=sel.map(k=>`<option value="${k}">${N[k][0]}</option>`).join('');$(id).onchange=update});
$('from').value='gate';$('to').value='lib';
try{const m=/^#(\w+)-(\w+)$/.exec(location.hash);if(m&&N[m[1]]&&N[m[1]][3]&&N[m[2]]&&N[m[2]][3]){$('from').value=m[1];$('to').value=m[2]}}catch(e){}
$('swap').onclick=()=>{const f=$('from').value;$('from').value=$('to').value;$('to').value=f;update()};
const QUICK={lib:'📚 Library',cafe:'🍽 Cafeteria',twin:'🎭 Twin Theatre',sports:'⚽ Sports Centre',law:'⚖ Law',senate:'🏛 Senate',deanery:'🏥 Deanery & Clinic',pg:'🎓 Post Graduate',park:'🅿 Parking'};
new ResizeObserver(()=>{document.documentElement.style.setProperty('--sh',mq.matches?sheet.offsetHeight+'px':'0px')}).observe(sheet);
const setOpen=o=>{sheet.classList.toggle('open',o);setTimeout(fit,340)};
{let gy=null;const gb=$('grab');
 gb.addEventListener('pointerdown',e=>{gy=e.clientY;gb.setPointerCapture(e.pointerId)});
 gb.addEventListener('pointerup',e=>{if(gy===null)return;const dy=e.clientY-gy;gy=null;setOpen(Math.abs(dy)<10?!sheet.classList.contains('open'):dy<0)});
 gb.onclick=e=>{if(e.detail===0)setOpen(!sheet.classList.contains('open'))}} // keyboard activation
const cap=s=>s[0].toUpperCase()+s.slice(1),r10=d=>Math.max(10,Math.round(d/10)*10);
function update(){
 const s=$('from').value,t=$('to').value,p=s===t?[s]:path(s,t);act=-1;$('navbar').hidden=true;
 renderChips();
 try{history.replaceState(null,'','#'+s+'-'+t)}catch(e){}
 if(!p||p.length<2){cur={s,t,p:null};draw();$('d').textContent=s===t?'You are here':'No route';$('t').textContent='';$('r').textContent=s===t?'Pick a different destination.':'These places are not connected in the map data.';$('steps').innerHTML='';fit();return}
 const legs=legsOf(p),tot=legs.reduce((a,x)=>a+x.d,0);cur={s,t,p,legs};pushRecent(s,t);
 $('d').textContent='about '+r10(tot)+' m';$('t').textContent=Math.max(1,Math.round(tot/SPD))+' min walk';$('r').textContent=N[s][0]+' → '+N[t][0];$('info').textContent='Destination type: '+(CAT[t]||'Place');favBtn();
 let left=tot;
 $('steps').innerHTML=legs.map((x,i)=>{const end=x.n[x.n.length-1],last=end===t,min=Math.max(1,Math.round(x.d/SPD)),lm=lms(x,[s,t,end]),rem=r10(left);left-=x.d;
  const ic=i===0?'&#8593;':x.t.includes('left')?'&#8624;':x.t.includes('right')?'&#8625;':'&#8593;',ti=i===0?'Head out from '+N[x.n[0]][0]:cap(x.t)+' at '+N[x.n[0]][0];
  const dt='Walk about '+r10(x.d)+' m ('+min+' min)'+(x.pass.length?', passing '+x.pass.join(' and '):'')+', then '+(last?'arrive at ':'reach ')+N[end][0]+'.'+(last?' Your destination will be straight ahead.':'');
  return `<li><button class="st" data-i="${i}" aria-current="false"><span class="ic" aria-hidden="true">${ic}</span><span class="tx"><b>${ti}</b><span class="mute">${dt}</span>${lm.length?`<span class="lm">&#128065; ${lm.join(' · ')}</span>`:''}<span class="rem">Step ${i+1} of ${legs.length} · ${rem} m to go</span></span></button></li>`}).join('')
  +`<li><div class="st" style="cursor:default"><span class="ic flag" aria-hidden="true">&#9873;</span><span class="tx"><b>You have arrived at ${N[t][0]}</b></span></div></li>`;
 draw();fit()}
$('steps').onclick=e=>{const b=e.target.closest('.st[data-i]');if(!b)return;const i=+b.dataset.i;
 if(act===i){act=-1;$('navbar').hidden=true;document.querySelectorAll('.st[data-i]').forEach(x=>x.setAttribute('aria-current',false));draw();fit()}else goStep(i)};
/* ===== 7. EXTRAS: detailed directions, step mode, voice, share, saved places, settings ===== */
const segs=ids=>ids.slice(1).map((n,i)=>[A(ids[i]),A(n)]);
function near(ids,pt){let b=[1e9,'left'];segs(ids).forEach(([p,q])=>{const d=segd(pt[0],pt[1],p,q);if(d<b[0])b=[d,(q[0]-p[0])*(pt[1]-p[1])-(q[1]-p[1])*(pt[0]-p[0])>0?'right':'left']});return b}
const lms=(g,skip)=>sel.filter(k=>!skip.includes(k)).map(k=>({k,r:near(g.n,A(k))})).filter(o=>o.r[0]<24).sort((a,b)=>a.r[0]-b.r[0]).slice(0,2).map(o=>N[o.k][0]+' on your '+o.r[1]);
const ls={g:(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let favs=ls.g('fav',[]),recs=ls.g('rec',[]);SPD=ls.g('spd',80);OP.lb=ls.g('lb',true);OP.tr=ls.g('tr',true);
const CAT={comp:'Academic',sms:'Academic',health:'Academic',nurs:'Academic',law:'Academic',pg:'Academic',lib:'Library',elib:'Library',deanery:'Administrative and health',senate:'Administrative',pres:'Administrative',twin:'Lecture theatre',sports:'Sports',cafe:'Food',huts:'Open space',park:'Parking',sec:'Services',gen:'Services',gate:'Entrance'};
const toast=m=>{const e=$('toast');e.textContent=m;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2200)};
function renderChips(){const t=$('to').value,ids=[...favs.filter(k=>N[k]),...Object.keys(QUICK).filter(k=>!favs.includes(k))];
 $('chips').innerHTML=ids.map(k=>`<button class="chip" data-k="${k}" aria-pressed="${k===t}">${favs.includes(k)?'★ '+N[k][0]:QUICK[k]||N[k][0]}</button>`).join('')}
$('chips').onclick=e=>{const b=e.target.closest('.chip');if(b){$('to').value=b.dataset.k;update()}};
const renderRec=()=>{$('rec').innerHTML=recs.filter(r=>N[r[0]]&&N[r[1]]).map((r,i)=>`<button class="chip" data-i="${i}">↺ ${N[r[0]][0]} → ${N[r[1]][0]}</button>`).join('')};
$('rec').onclick=e=>{const b=e.target.closest('.chip');if(b){const r=recs[+b.dataset.i];$('from').value=r[0];$('to').value=r[1];update()}};
function pushRecent(s,t){recs=[[s,t],...recs.filter(r=>r[0]!==s||r[1]!==t)].slice(0,3);ls.s('rec',recs);renderRec()}
const favBtn=()=>{$('fav').textContent=favs.includes($('to').value)?'★ Saved':'☆ Save'};
$('fav').onclick=()=>{const t=$('to').value;favs=favs.includes(t)?favs.filter(k=>k!==t):[t,...favs].slice(0,6);ls.s('fav',favs);favBtn();renderChips();toast(favs.includes(t)?'Saved to quick places':'Removed from quick places')};
$('pl').innerHTML=sel.map(k=>`<option value="${N[k][0]}">`).join('');
$('q').onchange=()=>{const v=$('q').value.trim().toLowerCase(),k=sel.find(k=>N[k][0].toLowerCase()===v)||sel.find(k=>N[k][0].toLowerCase().includes(v));
 if(v&&k){$('to').value=k;update()}else if(v)toast('No matching place');$('q').value=''};
function goStep(i){const L=cur&&cur.legs;if(!L||i<0||i>=L.length)return;act=i;const w0=sheet.classList.contains('open');sheet.classList.add('open');
 document.querySelectorAll('.st[data-i]').forEach(x=>x.setAttribute('aria-current',+x.dataset.i===i));
 $('navbar').hidden=false;$('ns').textContent='Step '+(i+1)+' of '+L.length;
 const el=document.querySelector('.st[data-i="'+i+'"]');if(el)el.scrollIntoView({block:'nearest',behavior:'smooth'});
 draw();setTimeout(()=>fit(L[i].n),w0?60:340)}
$('nav').onclick=()=>goStep(0);$('pv').onclick=()=>goStep(act-1);$('nx').onclick=()=>goStep(act+1);
$('say').onclick=()=>{try{speechSynthesis.cancel();if(!cur||!cur.legs)return;const e=[...document.querySelectorAll('.st[data-i]')];
 speechSynthesis.speak(new SpeechSynthesisUtterance((act>=0?[e[act]]:e).map(x=>x.querySelector('.tx').innerText.replace(/Step \d+ of \d+.*$/,'')).join('. ')))}catch(e){toast('Speech is not available here')}};
$('shr').onclick=async()=>{const u=location.href,x='Route from '+N[$('from').value][0]+' to '+N[$('to').value][0];
 try{if(navigator.share)await navigator.share({title:'MAAUN Wayfinder',text:x,url:u});else{await navigator.clipboard.writeText(u);toast('Link copied')}}catch(e){toast('Copy the link from the address bar')}};
const press=(g,v)=>document.querySelectorAll(g+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==v));
$('op').onclick=()=>{$('opts').hidden=!$('opts').hidden};
$('spd').onclick=e=>{const v=e.target.dataset.v;if(v){SPD=+v;ls.s('spd',SPD);press('#spd',SPD);update()}};
$('lb').checked=OP.lb;$('tr').checked=OP.tr;
$('lb').onchange=e=>{OP.lb=e.target.checked;ls.s('lb',OP.lb);draw()};$('tr').onchange=e=>{OP.tr=e.target.checked;ls.s('tr',OP.tr);draw()};
const theme=v=>{if(v==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=v;ls.s('thm',v);press('#thm',v)};
$('thm').onclick=e=>{if(e.target.dataset.v)theme(e.target.dataset.v)};theme(ls.g('thm','auto'));press('#spd',SPD);renderRec();
update();
