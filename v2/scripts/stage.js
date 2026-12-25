/* ═════════ 이벤트 장면 무대 정리: 세우는 자리 · 걷는 길 · 등장/퇴장 · 시선 (대사는 건드리지 않음) ═════════ */
const STG={SIT:new Set(['sit','tea','write','dsit','sleep','bed']),WALKOK:['rug','painting','stairs','line','bed_planter','wallpic'],late:new Set(),auto:false,apart:false,fast:false,wt0:0};
function stFree(a,x,y){if(!inMap(a,x,y)||solidIn(a,x,y)||doorAt(a,x,y))return false;const o=objAt(a,x,y);return !(o&&o.walk&&!STG.WALKOK.includes(o.k));}
function stActors(self){return [P,...npcs.filter(n=>n.area===S.area&&!n.hidden)].filter(o=>o!==self);}
function stOcc(self){const s=new Set();for(const o of stActors(self)){const mv=CUE.mv.find(q=>q.n===o),t=mv&&mv.pts.length?mv.pts[mv.pts.length-1]:tileOf(o);s.add(t[0]+','+t[1]);}return s;}
/* 시작 칸에서 걸어서 닿는 칸들: key → [걸음 수, 앞 칸] */
function stFlood(sx,sy,occ,max){const a=AREAS[S.area],M=new Map([[sx+','+sy,[0,null]]]),q=[[sx,sy]];let h=0;while(h<q.length){const [x,y]=q[h++],d=M.get(x+','+y)[0];if(d>=max)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,k=X+','+Y;if(M.has(k)||!stFree(a,X,Y)||(occ&&occ.has(k)))continue;M.set(k,[d+1,x+','+y]);q.push([X,Y]);}}return M;}
function stRoute(n,to){const [sx,sy]=tileOf(n),k=to[0]+','+to[1];if(sx===to[0]&&sy===to[1])return [];const back=M=>{const o=[];let c=k;while(c&&c!==sx+','+sy){o.unshift(c.split(',').map(Number));c=M.get(c)[1];}return o;};
  const occ=stOcc(n);occ.delete(k);const A1=stFlood(sx,sy,occ,60),A2=stFlood(sx,sy,null,60);const a1=A1.get(k),a2=A2.get(k);if(a1&&(!a2||a1[0]<=a2[0]+6))return back(A1);return a2?back(A2):null;}
/* 너무 멀거나 길이 없으면, 목표에서 걸어올 만한 가까운 곳까지 먼저 옮긴 뒤 걷는다 (벽을 뚫거나 수십 칸을 걷지 않게) */
function stWalk(n,to,c,lim){let r=stRoute(n,to);if(!r||r.length>lim){const occ=stOcc(n),M=stFlood(to[0],to[1],occ,5),[sx,sy]=tileOf(n);let b=null,bd=1e9;for(const [k,v] of M){if(v[0]<2||occ.has(k))continue;const [x,y]=k.split(',').map(Number),d=Math.hypot(x-sx,y-sy);if(d<bd){bd=d;b=[x,y];}}if(!b)b=to;n.x=b[0]*T+8;n.y=b[1]*T+14;r=stRoute(n,to)||[];}
  if(!r.length){if(c.dir)n.dir=DIRN[c.dir]??n.dir;if(c.faceTo)stFace(n,c.faceTo,true);n.cueMv=false;return false;}
  CUE.mv.push({n,pts:r,dir:c.dir,wait:!!c.wait,faceTo:c.faceTo});n.cueMv=true;return !!c.wait;}
function stFace(n,o,both){const f=(p,q)=>{if(STG.SIT.has(p.pose))return;const dx=q.x-p.x,dy=q.y-p.y;p.dir=Math.abs(dx)>=Math.abs(dy)?(dx<0?2:3):(dy<0?1:0);};f(n,o);if(both)f(o,n);}

/* 말하는 사람은 모두 세움 (전에는 앞의 4명만 → 나머지는 목소리만 들림) */
castOf=function(who,lines){const nm={};for(const id of ALL_IDS)nm[CH[id].name]=id;const s=new Set();if(who)s.add(who);
  const scan=arr=>{for(const L of arr||[]){if(!L)continue;if(L.s==='npc'&&L.w)s.add(L.w);if(L.s==='gst'&&nm[L.nm])s.add(nm[L.nm]);if(L.c)for(const o of L.c)scan(o.r);}};scan(lines);
  return [...s].filter(id=>npcs.some(n=>n.id===id)).slice(0,9);};
/* 세우는 자리: 걸어서 닿는 가까운 칸(울타리·벽 너머 X, 의자 위 X). 양옆을 먼저 쓰고, 에레나 바로 아래 칸은 얼굴을 가리므로 마지막 */
stageCast=function(cast){const a=AREAS[S.area],[px,py]=tileOf(P),M=stFlood(px,py,null,7),fr=[[0,1],[0,-1],[-1,0],[1,0]][P.dir],used=[[px,py]];let first=null;
  const plot=(x,y)=>typeof isPlot==='function'&&isPlot(S.area,x,y);
  const cost=(x,y,d)=>{const dx=x-px,dy=y-py;let c=d-(dx*fr[0]+dy*fr[1]>0?.6:0);if(dx===0)c+=dy>0?4:1.5;if(STG.auto&&Math.abs(dy)>1)c+=3*(Math.abs(dy)-1);if(plot(x,y))c+=5;for(const [ux,uy] of used)if(ux===x&&Math.abs(uy-y)===1)c+=2.5;return c;};
  for(const id of cast){const n=npcs.find(n=>n.id===id);n.path=[];n.door=null;n.kneel=false;n.frame=0;n.pose='stand';
    if(STG.late.has(id)){n._sh=!!n.hidden;n.hidden=true;n.scene=true;continue;}n.scene=true;n.hidden=false;
    const [nx,ny]=tileOf(n),near=n.area===S.area&&M.has(nx+','+ny)&&M.get(nx+','+ny)[0]<=4&&!used.some(u=>u[0]===nx&&u[1]===ny)&&!(nx===px&&ny===py+1);
    if(near)used.push([nx,ny]);else{let b=null,bc=1e9;for(const [k,v] of M){if(!v[0])continue;const [x,y]=k.split(',').map(Number);if(used.some(u=>u[0]===x&&u[1]===y))continue;const c=cost(x,y,v[0]);if(c<bc){bc=c;b=[x,y];}}
      if(!b)b=freeNear(px+1,py);n.area=S.area;n.x=b[0]*T+8;n.y=b[1]*T+14;used.push(b);}
    face(n);if(!first)first=n;}
  if(first)stFace(P,first);};

{const _rc=runCue;runCue=function(c){const d=c.do;
  if(d==='walk'||(d==='place'&&c.to)){const n=cueActor(c.who);const sp=n&&cueSpot(c.to||c.at,n);if(!n||!sp)return false;return stWalk(n,sp,c,20);}
  if(d==='near'){const n=cueActor(c.who),o=cueActor(c.to||'me');if(!n||!o||n===o)return false;const [ox,oy]=tileOf(o),[tx,ty]=tileOf(n),a=AREAS[S.area];c=Object.assign({},c,{faceTo:o});
    if(Math.abs(ox-tx)+Math.abs(oy-ty)===1&&stFree(a,tx,ty)){n.x=tx*T+8;n.y=ty*T+14;stFace(n,o,true);return false;}
    const occ=stOcc(n);let b=null,bc=1e9;for(const [dx,dy,p] of [[-1,0,0],[1,0,0],[0,-1,2],[0,1,3]]){const x=ox+dx,y=oy+dy;if(!stFree(a,x,y)||occ.has(x+','+y))continue;const r=stRoute(n,[x,y]);const k=(r?r.length:40)+p;if(k<bc){bc=k;b=[x,y];}}
    if(!b){stFace(n,o,true);return false;}return stWalk(n,b,c,10);}
  if(d==='step'){const n=cueActor(c.who);if(!n)return false;const a=AREAS[S.area],occ=stOcc(n);let [x,y]=tileOf(n);let L=[];for(let k=0;k<Math.abs(c.dx||0);k++)L.push([Math.sign(c.dx),0]);for(let k=0;k<Math.abs(c.dy||0);k++)L.push([0,Math.sign(c.dy)]);
    for(const [dx,dy] of L)if(stFree(a,x+dx,y+dy)&&!occ.has((x+dx)+','+(y+dy))){x+=dx;y+=dy;}return stWalk(n,[x,y],c,10);}
  /* enter: 가까운 문 쪽(또는 몇 칸 밖)에서 나타나 걸어온다 · exit: 걸어 나가 사라진다 · away: 상대에게서 물러선다 */
  if(d==='enter'){let w=false;for(const id of [].concat(c.who)){const n=npcs.find(n=>n.id===id);if(!n)continue;const on=n.area===S.area&&!n.hidden&&n.scene;if(!on){STG.late.delete(id);n.area='';n.hidden=false;n.pose='stand';const [px,py]=tileOf(P),a=AREAS[S.area],occ=stOcc(n),M=stFlood(px,py,null,7);let b=null,bc=1e9;
        for(const [k,v] of M){if(v[0]<3||occ.has(k))continue;const [x,y]=k.split(',').map(Number);if(Math.abs(x-px)*T>VW*.46||Math.abs(y-py)*T>VH*.4)continue;let dd=9;for(const dr of a.doors)dd=Math.min(dd,Math.abs(dr.x-x)+Math.abs(dr.y-y));const q=dd*1.5-v[0];if(q<bc){bc=q;b=[x,y];}}
        if(!b)b=freeNear(px+2,py);n.area=S.area;n.scene=true;n.path=[];n.door=null;n.x=b[0]*T+8;n.y=b[1]*T+14;if(SCENE&&!SCENE.cast.includes(id)){(SCENE.extra=SCENE.extra||[]).push(n);}}
      const [ox,oy]=tileOf(P),occ=stOcc(n),M=stFlood(...tileOf(n),occ,14);let t=null,tc=1e9;for(const [k,v] of M){const [x,y]=k.split(',').map(Number),dd=Math.abs(x-ox)+Math.abs(y-oy);if(dd<1||occ.has(k))continue;let q=dd*2+v[0]*.2+(x===ox?(y>oy?5:2):0);if(occ.has(x+','+(y+1))||occ.has(x+','+(y-1)))q+=4;if(Math.abs(y-oy)>1)q+=5*(Math.abs(y-oy)-1);if(q<tc){tc=q;t=[x,y];}}
      if(t&&stWalk(n,t,{wait:c.wait,faceTo:P},14))w=true;}return w;}
  if(d==='exit'){const n=cueActor(c.who);if(!n||n===P)return false;const occ=stOcc(n),M=stFlood(...tileOf(n),occ,6),[px,py]=tileOf(P);let b=null,bd=-1;for(const [k,v] of M){const [x,y]=k.split(',').map(Number),q=Math.hypot(x-px,y-py)+v[0]*.1;if(q>bd){bd=q;b=[x,y];}}
    if(!b)return false;const w=stWalk(n,b,{wait:c.wait},14),m=CUE.mv.find(m=>m.n===n);if(m)m.gone=1;return w;}
  if(d==='away'){const n=cueActor(c.who),o=cueActor(c.from||'me');if(!n||!o)return false;const occ=stOcc(n),M=stFlood(...tileOf(n),occ,c.n||1),[ox,oy]=tileOf(o);let b=null,bd=-1;for(const [k] of M){const [x,y]=k.split(',').map(Number),q=Math.hypot(x-ox,y-oy);if(q>bd){bd=q;b=[x,y];}}const w=b&&stWalk(n,b,{wait:c.wait},6);const m=CUE.mv.find(m=>m.n===n);if(m)m.look=o;return !!w;}
  /* apart: 둘이 따로 이야기하는 걸 엿보는 장면 — 상대들을 몇 칸 떨어뜨려 서로 마주 보게 */
  if(d==='apart'){STG.auto=false;const L=c.ids.map(id=>cueActor(id)).filter(Boolean),[px,py]=tileOf(P),M=stFlood(px,py,null,8);let b=null,bc=1e9;for(const [k,v] of M){const [x,y]=k.split(',').map(Number);if(v[0]<4||!M.has((x+1)+','+y)||Math.abs(x-px)*T>VW*.4||Math.abs(y-py)*T>VH*.33)continue;const q=Math.abs(v[0]-5);if(q<bc){bc=q;b=[x,y];}}
    if(b&&L[0]&&L[1]){L[0].x=b[0]*T+8;L[1].x=(b[0]+1)*T+8;L[0].y=L[1].y=b[1]*T+14;stFace(L[0],L[1],true);stFace(P,L[0]);}return false;}
  if(d==='guests'){const g=venueMarks()._g||[],a=AREAS[S.area];let i=0;for(const id of c.ids||[]){const n=npcs.find(n=>n.id===id);if(!n||!g[i])continue;if(SCENE&&SCENE.cast.includes(id)&&!n.hidden&&n.area===S.area)continue;
      const occ=stOcc(n);let b=null;for(let r=0;r<=4&&!b;r++)for(let dy=-r;dy<=r&&!b;dy++)for(let dx=-r;dx<=r&&!b;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=g[i][0]+dx,y=g[i][1]+dy;if(stFree(a,x,y)&&!occ.has(x+','+y))b=[x,y];}
      if(!b){i++;continue;}n.area=S.area;n.hidden=false;n.scene=true;n.pose='stand';n.path=[];n.door=null;n.x=b[0]*T+8;n.y=b[1]*T+14;n.dir=g[i][2]||0;if(SCENE&&!SCENE.cast.includes(id))(SCENE.extra=SCENE.extra||[]).push(n);i++;}return false;}
  if(d==='emote'){if(c.e==='…'||c.e==='땀'){if(SCENE)SCENE.emo={id:c.who==='me'||!c.who?'me':c.who,ch:c.e,t:performance.now()};return false;}}
  return _rc(c);};}
{const _de=drawEmote;drawEmote=function(sx,sy,ch,t){_de(sx,sy,ch,t);const by=sy-44+Math.round(Math.sin(t/120)*1.5);
  if(ch==='…'){ctx.fillStyle='#3a2a2a';for(const i of [-3,0,3])ctx.fillRect(sx+i,by+4,2,2);}
  else if(ch==='땀'){ctx.fillStyle='#5a9ac8';ctx.fillRect(sx,by+1,1,2);ctx.fillRect(sx-1,by+3,3,3);ctx.fillRect(sx,by+6,1,1);ctx.fillStyle='#cfe8f6';ctx.fillRect(sx-1,by+4,1,1);}};}
/* 걷는 동안 화면을 누르면 빨리 감기, 혹시 막히면 스스로 끝냄 */
for(const ev of ['pointerdown','keydown'])window.addEventListener(ev,()=>{if(D&&D.waitCue&&performance.now()-STG.wt0>250)STG.fast=true;},{capture:true,passive:true});
{const _ct=cueTick;cueTick=function(dt){const now=performance.now();if(D&&D.waitCue){if(!STG.wt0)STG.wt0=now;if(now-STG.wt0>14000)for(const m of CUE.mv)if(m.wait&&m.pts.length){const [x,y]=m.pts[m.pts.length-1];m.n.x=x*T+8;m.n.y=y*T+14;m.pts.length=0;}}else{STG.wt0=0;STG.fast=false;}
  const end=CUE.mv.filter(m=>m.gone||m.look);_ct(STG.fast?dt*3:dt);for(const m of end)if(!CUE.mv.includes(m)){if(m.gone){m.n.hidden=true;}if(m.look)stFace(m.n,m.look);}};}

/* 글에는 움직임이 있는데 화면은 가만히 있던 장면: 그 줄 앞(b)·뒤(a)에 연출을 끼움 */
const E1=(who,wait=true)=>({do:'enter',who,wait});
const STAGE_ADD=[
 ['b','예법? 여기선 문 앞에서 큰 소리',[E1('roewen')]],['b','정식이라면 정식으로 하지. 이틀 뒤',[E1('kairan')]],
 ['a','문밖에서 박수 소리가 났다. 엿듣던',[E1(['marta','tim','brant'])]],
 ['a','영문도 모르는 팀이 그렌의 손에 끌려',[E1(['tim','gren'])]],
 ['a','방문 틈으로 작은 금빛 머리가 쑥',[E1('tim')]],
 ['a','«두 사람분» 점심을 들고 들어왔다',[E1('edmund')]],
 ['a','그는 그 말만 남기고 본관으로 걸어갔다',[{do:'exit',who:'kairan',wait:true}]],
 ['a','로웬이 목검 두 자루를 어깨에 걸치고 휘파람',[E1('roewen')]],
 ['a','팀이 눈밭을 깡충깡충 뛰어왔다',[E1('tim')]],
 ['b','오, 꼬마들! 이거 적군 성이냐',[E1('roewen')]],
 ['a','귀까지 빨개진 채 뒷걸음질 쳤다',[{do:'away',who:'me',from:'kairan',n:1,wait:true}]],
 ['a','그 앞에 카이런이 무릎을 꿇고 앉아',[{do:'pose',who:'kairan',pose:'kneel'}]],['a','카이런은 지푸라기를 털고 일어섰다',[{do:'pose',who:'kairan',pose:'stand'}]],
 ['b','어어?! 꼬마, 그거 내려놔',[E1('roewen')]],
 ['a','그녀가 비틀거리며 물러섰다',[{do:'away',who:'me',from:'roewen',n:1,wait:true}]],
 ['a','결국 자기가 무릎을 꿇었다. 나뭇가지를',[{do:'pose',who:'tim',pose:'kneel'}]],
 ['a','휴게실 문이 열리고 촛불 꽂힌 꿀케이크',[E1(['brant','marta','edmund','demian'])]],
 ['b','서재를 나서는데, 문틈으로',[{do:'apart',ids:['kairan','edmund']}]],
 ['a','숨을 죽인 채 뒷걸음질 쳤다',[{do:'away',who:'me',from:'kairan',n:2,wait:true}]],
];
function stInject(ls,late){let ch=false;const out=[];for(const L of ls){if(!L){continue;}if(L.c){const c=L.c.map(o=>{if(!o.r)return o;const r=stInject(o.r,late);if(r!==o.r){ch=true;return Object.assign({},o,{r});}return o;});out.push(ch?Object.assign({},L,{c}):L);continue;}
  const h=L.t&&STAGE_ADD.filter(r=>L.t.includes(r[1]));if(!h||!h.length){out.push(L);continue;}ch=true;const put=k=>{for(const r of h)if(r[0]===k)for(const q of r[2]){out.push({cue:q});if(q.do==='enter'&&late)for(const id of [].concat(q.who))late.add(id);}};put('b');out.push(L);put('a');}
  return ch?out:ls;}
{const _ps=playScene;playScene=function(m,who,lines,after,opt){const had=JSON.stringify(lines||[]).includes('"cue"');STG.late=new Set();STG.auto=!had;const L=had?lines:stInject((lines||[]).filter(Boolean),STG.late);
  STG.spy=(lines||[]).some(x=>x&&x.t&&x.t.includes('숨을 죽인 채 뒷걸음질 쳤다'));if(STG.spy)STG.late.add('edmund');
  return _ps(m,who,L,after,opt);};}
{const _es=endScene;endScene=function(){const L=[...STG.late];STG.late=new Set();STG.auto=false;const r=_es.apply(this,arguments);for(const id of L){const n=npcs.find(n=>n.id===id);if(n&&n.hidden&&!n._sh)n.hidden=false;if(n)n.scene=false;}return r;};}
/* 시선: 말하는 사람을 바라봄 (연출 대본이 따로 있는 장면 · 손잡기 · 나란히 하는 데이트는 제외) */
{const _sl=showLine;showLine=function(){const r=_sl.apply(this,arguments);try{if(D&&D.scene&&SCENE&&STG.auto&&!SCENE.hold&&!SCENE.act&&!SCENE.picnic&&!SCENE.table&&!CUE.mv.length){const L=D.lines[D.i];if(L&&!L.c&&!L.cue&&L.s!=='nar'){const id=L.s==='npc'?(L.w||D.who):L.s==='gst'?ALL_IDS.find(i=>CH[i].name===L.nm):null,sp=L.s==='me'?P:npcs.find(n=>n.id===id&&n.area===S.area&&!n.hidden);
    if(sp)for(const o of [P,...SCENE.cast.map(i=>npcs.find(n=>n.id===i)),...(SCENE.extra||[])]){if(!o||o===sp||o.hidden||o.kneel)continue;stFace(o,sp);if(o===P&&!sp.kneel)stFace(sp,P);}}}}catch(e){}return r;};}

/* 카메라: 모두 한 화면에 들어오면 가운데, 아니면 말하는(걷는) 사람과 에레나, 그것도 멀면 말하는 사람 */
function stSpeaker(){if(!D||!D.lines)return null;const mv=CUE.mv.find(m=>m.wait);if(D.waitCue&&mv)return mv.n;for(let i=Math.min(D.i,D.lines.length-1);i>=0;i--){const L=D.lines[i];if(!L)continue;if(L.s==='me')return P;const id=L.s==='npc'?(L.w||D.who):L.s==='gst'?ALL_IDS.find(k=>CH[k].name===L.nm):null;if(id){const n=npcs.find(n=>n.id===id);return n&&n.area===S.area&&!n.hidden?n:null;}}return null;}
/* 대화창과 위쪽 띠를 뺀, 실제로 보이는 화면 띠 (게임 픽셀) — 그 한가운데에 인물이 오게 한다 */
const STV={t:0,top:0,bot:0};
function stView(){const now=performance.now();if(STV.bot&&now-STV.t<250&&STV.vh===VH)return STV;STV.t=now;const cv=ctx.canvas,r=cv.getBoundingClientRect(),k=VH/(r.height||1),dl=$('#dlg');let top=STV.vh===VH?STV.top:0,bot=STV.vh===VH&&STV.bot?STV.bot:VH*.62;
  if(dl&&!dl.hidden){const q=dl.getBoundingClientRect();if(q.height>20)bot=Math.max(VH*.35,Math.min(VH,(q.top-r.top)*k));}
  const lb=$('#lbT');if(lb){const q=lb.getBoundingClientRect();top=Math.max(0,(q.bottom-r.top)*k);}
  STV.top=Math.min(top,VH*.3);STV.bot=bot;STV.vh=VH;return STV;}
function stCam(){const v=stView(),vh=v.bot-v.top,off=VH/2-(v.top+v.bot)/2;
  /* 인물 상자: 머리 위(-30)부터 발(+2)까지 */
  const on=SCENE.cast.concat((SCENE.extra||[]).map(n=>n.id)).map(id=>npcs.find(n=>n.id===id)).filter(n=>n&&n.area===S.area&&!n.hidden),core=on.filter(n=>SCENE.cast.includes(n.id)||(D&&D.scene&&STG.auto)),box=L=>{const xs=L.map(o=>o.x),ys=L.map(o=>o.y);return [Math.min(...xs)-9,Math.max(...xs)+9,Math.min(...ys)-31,Math.max(...ys)+3];},mid=b=>[(b[0]+b[1])/2,(b[2]+b[3])/2+off],fit=b=>b[1]-b[0]<=VW-8&&b[3]-b[2]<=vh-2;
  let b=box([P,...core]);if(fit(b))return mid(b);const sp=stSpeaker();if(!sp||sp===P){const near=on.slice().sort((p,q)=>Math.hypot(p.x-P.x,p.y-P.y)-Math.hypot(q.x-P.x,q.y-P.y))[0];b=box(near?[P,near]:[P]);return fit(b)?mid(b):mid(box([P]));}
  b=box([P,sp]);return fit(b)?mid(b):mid(box([sp]));}
/* 데이트 자세 때문에 자리를 옮긴 뒤 다른 등장인물과 겹치면 비켜 세움 */
{const _ad=applyDatePose;applyDatePose=function(){const id=PEND_POSE&&PEND_POSE.id;_ad();if(!SCENE)return;const a=AREAS[S.area];for(const k of SCENE.cast){const n=npcs.find(n=>n.id===k);if(!n||k===id||n.hidden)continue;const [x,y]=tileOf(n),occ=stOcc(n);if(!occ.has(x+','+y)&&stFree(a,x,y))continue;const M=stFlood(...tileOf(P),null,6);let b=null,bd=99;for(const [q,v] of M){const [X,Y]=q.split(',').map(Number);if(occ.has(q)||v[0]<2||(X===tileOf(P)[0]&&Y>tileOf(P)[1]))continue;if(v[0]<bd){bd=v[0];b=[X,Y];}}if(b){n.x=b[0]*T+8;n.y=b[1]*T+14;face(n);}}};}
/* 약속 장소가 분수·가구 칸에 걸린 데이트 → 가까운 빈칸 */
for(const L of Object.values(DATES))for(const d of L){const a=AREAS[d.area];if(!a||!d.spot||stFree(a,d.spot[0],d.spot[1]))continue;let b=null;for(let r=1;r<=5&&!b;r++)for(let dy=-r;dy<=r&&!b;dy++)for(let dx=-r;dx<=r&&!b;dx++){const x=d.spot[0]+dx,y=d.spot[1]+dy;if(Math.max(Math.abs(dx),Math.abs(dy))===r&&stFree(a,x,y)&&stFree(a,x+1,y)&&roomIn(a,x,y)===roomIn(a,d.spot[0],d.spot[1]))b=[x,y];}if(b)d.spot=[b[0],b[1],d.spot[2]];}

/* 이름표: 긴 풀네임이 «…»로 잘리지 않게 글자 크기를 줄여 맞춤 */
{const _sl=showLine;showLine=function(){const r=_sl.apply(this,arguments);try{const e=$('#pname');if(e&&e.offsetParent){e.style.removeProperty('font-size');let z=parseFloat(getComputedStyle(e).fontSize);while(e.scrollWidth>e.clientWidth+.5&&z>9){z-=.5;e.style.setProperty('font-size',z+'px','important');}}}catch(e){}return r;};}

/* 36일 «무기고 열쇠»를 놓쳐도 데미안은 다음 날 배속된다 (전에는 끝까지 나타나지 않고 이벤트에서 목소리만 들림) */
function stMeet(){if(S&&S.f&&!S.f.demian&&(S.day>36||S.story.armory==='missed'))S.f.demian=1;}
{const _nd=newDay;newDay=function(){const r=_nd.apply(this,arguments);stMeet();return r;};}
{const _cs=checkStory;checkStory=function(){stMeet();return _cs.apply(this,arguments);};}
