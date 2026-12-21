/* ── 바깥 이동 편하게: 나무·덤불이 만드는 좁은 틈 넓히기, 다른 나무 잎 속에 숨은 나무 치우기, 가려진 장식 기둥 끄기 ──
   (지도 글자만 바꿈. 그림은 뒤이어 바깥 지역을 다시 그릴 때 함께 반영) */
(function(){const DECO='tIz',out=[];
  /* 0) 정자 등 큰 소품 밑에 가려진 대리석 기둥은 끄고 막힘도 풂 */
  if(typeof DECO4!=='undefined')for(const d of DECO4){if(d.off||!d.k)continue;const a=AREAS[d.a];if(!a)continue;
    if(a.objs.some(o=>!o.walk&&(o.k==='gazebo'||o.w*o.h>=6)&&d.x>=o.x-1&&d.x<=o.x+o.w&&d.y>=o.y-4&&d.y<o.y+o.h)){d.off=1;if(a.blk)a.blk[d.y*a.MW+d.x]=0;out.push(d.a+' '+d.x+','+d.y+' hidden-column');}}
  for(const a of Object.values(AREAS)){if(!a.outdoor||!a.map)continue;const W=a.MW,H=a.MH,m=a.map;
    const blkd=(x,y)=>x<0||y<0||x>=W||y>=H||solidIn(a,x,y);
    const isD=(x,y)=>x>0&&y>0&&x<W-1&&y<H-2&&DECO.includes(m[y][x]);
    const clr=(x,y,why)=>{m[y][x]=',';if(a.floor&&a.floor[y]&&DECO.includes(a.floor[y][x]))a.floor[y][x]=',';out.push(a.id+' '+x+','+y+' '+why);};
    /* 1) 아래쪽 나무의 잎(가로 3칸 · 위로 4칸)에 묻혀 안 보이는 나무·덤불·가로등 */
    const canopy=(x,y)=>{for(let dy=1;dy<=4;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy;if(yy<H&&'tI'.includes((m[yy]||[])[x+dx]))return true;}return false;};
    for(let y=1;y<H-2;y++)for(let x=1;x<W-1;x++){const c=m[y][x];if(!'tIzl'.includes(c)||!canopy(x,y))continue;clr(x,y,'hidden-'+c);
      if(c==='l'&&typeof LAMPS!=='undefined'&&LAMPS[a.id])LAMPS[a.id]=LAMPS[a.id].filter(p=>!(p[0]===x*T+8&&p[1]===y*T-22));}
    /* 2) 좁은 틈·대각선 틈: 돌아가는 길이 멀 때(9걸음 넘게)만, 한쪽 나무·덤불을 치움. 쉽게 돌아갈 수 있는 숲·덤불 무리는 그대로 */
    const around=(s0,s1,ban)=>{const seen=new Set([s0+'']),q=[[...s0,0]];const bk=new Set(ban.map(p=>p+''));while(q.length){const [x,y,d]=q.shift();if(x===s1[0]&&y===s1[1])return d;if(d>12)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(seen.has(k)||bk.has(k)||blkd(nx,ny))continue;seen.add(k);q.push([nx,ny,d+1]);}}return 99;};
    const far=(p0,p1,ban)=>around(p0,p1,ban)>9;
    for(let pass=0;pass<4;pass++){let ch=0;
      for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(blkd(x,y)||doorAt(a,x,y))continue;
        const L=blkd(x-1,y),R=blkd(x+1,y),U=blkd(x,y-1),D=blkd(x,y+1);
        if(L&&R&&!U&&!D&&far([x,y-1],[x,y+1],[[x,y]])){if(isD(x-1,y)){clr(x-1,y,'gap↔');ch++;}else if(isD(x+1,y)){clr(x+1,y,'gap↔');ch++;}}
        else if(U&&D&&!L&&!R&&far([x-1,y],[x+1,y],[[x,y]])){if(isD(x,y-1)){clr(x,y-1,'gap↕');ch++;}else if(isD(x,y+1)){clr(x,y+1,'gap↕');ch++;}}}
      for(let y=1;y<H-2;y++)for(let x=1;x<W-2;x++){const p=blkd(x,y),q=blkd(x+1,y+1),r=blkd(x+1,y),s=blkd(x,y+1);
        if(p&&q&&!r&&!s&&far([x+1,y],[x,y+1],[])){if(isD(x,y)){clr(x,y,'diag');ch++;}else if(isD(x+1,y+1)){clr(x+1,y+1,'diag');ch++;}}
        else if(r&&s&&!p&&!q&&far([x,y],[x+1,y+1],[])){if(isD(x+1,y)){clr(x+1,y,'diag');ch++;}else if(isD(x,y+1)){clr(x,y+1,'diag');ch++;}}}
      if(!ch)break;}}
  window.WALKFIX=out;})();
/* ── 실내: 작은 짐(화분·바구니·양동이·통·자루·상자·책 더미·스탠드·의자 없는 걸상)이 만든 대각선 틈·좁은 길은
   같은 방 벽가의 빈칸으로 옮김 (문·NPC 자리·다른 길을 막지 않는 곳). 마땅한 자리가 없으면 치움.
   침대·탁자·소파·조리대·업무 가구는 건드리지 않음. */
(function(){const EX=['rug','painting','stairs','line','bed_planter'],CLUT=new Set(['plant','basket','bucket','barrel','sack','crate','books_pile','lamp','stool','tree_pot','globe','boxes']),log=[],changed=new Set();
  const actT={};for(const [k,v] of Object.entries(ACTS)){if(!Array.isArray(v))continue;const id=ACTS_AREA[k];for(const s of v)(actT[id]=actT[id]||new Set()).add(s[0]+','+s[1]);}
  for(const a of Object.values(AREAS)){if(a.outdoor||!a.map||!a.objs)continue;const W=a.MW,H=a.MH;
    const reb=()=>{if(typeof edBlk==='function')edBlk(a);};
    const pb=(x,y)=>{if(x<0||y<0||x>=W||y>=H||solidIn(a,x,y))return true;const o=objAt(a,x,y);return !!(o&&o.walk&&!EX.includes(o.k));};
    const wall=(x,y)=>x<0||y<0||x>=W||y>=H||SOLID.includes(a.map[y][x]);
    const around=(s0,s1,ban,lim)=>{const bk=new Set(ban.map(p=>p+'')),seen=new Set([s0+'']),q=[[...s0,0]];while(q.length){const [x,y,d]=q.shift();if(x===s1[0]&&y===s1[1])return d;if(d>lim)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(seen.has(k)||bk.has(k)||pb(nx,ny))continue;seen.add(k);q.push([nx,ny,d+1]);}}return 99;};
    /* 막힌 곳 찾기: [칸들, 원인 칸들] */
    const issues=(x0,y0,x1,y1)=>{const out=[];for(let y=Math.max(1,y0);y<=Math.min(H-2,y1);y++)for(let x=Math.max(1,x0);x<=Math.min(W-2,x1);x++){
        if(!pb(x,y)){const L=pb(x-1,y),R=pb(x+1,y),U=pb(x,y-1),D=pb(x,y+1);
          if(L&&R&&!U&&!D&&around([x,y-1],[x,y+1],[[x,y]],12)>9)out.push([[x-1,y],[x+1,y]]);
          if(U&&D&&!L&&!R&&around([x-1,y],[x+1,y],[[x,y]],12)>9)out.push([[x,y-1],[x,y+1]]);}
        if(x<W-2&&y<H-2){const p=pb(x,y),q=pb(x+1,y+1),r=pb(x+1,y),s=pb(x,y+1);
          if(p&&q&&!r&&!s&&around([x+1,y],[x,y+1],[],8)>4)out.push([[x,y],[x+1,y+1]]);
          else if(r&&s&&!p&&!q&&around([x,y],[x+1,y+1],[],8)>4)out.push([[x+1,y],[x,y+1]]);}}return out;};
    const reach=()=>{const d=a.doors[0];if(!d)return 0;const seen=new Set(),q=[[d.x,d.y]];seen.add(d.x+','+d.y);let n=0;while(q.length){const [x,y]=q.pop();n++;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(seen.has(k)||pb(nx,ny))continue;seen.add(k);q.push([nx,ny]);}}return n;};
    const skip=new Set();
    for(let pass=0;pass<12;pass++){const L=issues(0,0,W,H),n0=L.length;let did=false;
      for(const sides of L){const o=sides.map(([x,y])=>a.objs.find(o=>!o.it&&!o.walk&&CLUT.has(o.k)&&o.w===1&&o.h===1&&o.x===x&&o.y===y)).find(o=>o&&!skip.has(o));if(!o)continue;
        const rm=roomIn(a,o.x,o.y),ox=o.x,oy=o.y,r0=reach();let best=null;skip.add(o);
        for(let r=1;r<=5&&!best;r++)for(let dy=-r;dy<=r&&!best;dy++)for(let dx=-r;dx<=r&&!best;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=ox+dx,y=oy+dy;
          if(pb(x,y)||roomIn(a,x,y)!==rm||(actT[a.id]&&actT[a.id].has(x+','+y))||a.objs.some(q=>q!==o&&x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h))continue;
          if(!(wall(x-1,y)||wall(x+1,y)||wall(x,y-1)))continue;if(a.doors.some(d=>Math.abs(d.x-x)+Math.abs(d.y-y)<=2))continue;
          o.x=x;o.y=y;reb();if(issues(0,0,W,H).length<n0&&reach()>=r0-1&&!issues(x-2,y-2,x+2,y+2).some(sd=>sd.some(([p,q])=>p===x&&q===y)))best=[x,y];else{o.x=ox;o.y=oy;reb();}}
        if(best){log.push(`${a.id} ${o.k} ${ox},${oy}→${best}`);changed.add(a);did=true;break;}
        const i=a.objs.indexOf(o);a.objs.splice(i,1);reb();if(issues(0,0,W,H).length<n0){log.push(`${a.id} ${o.k} ${ox},${oy} 치움`);changed.add(a);did=true;break;}
        a.objs.splice(i,0,o);reb();}
      if(!did)break;}}
  for(const a of changed){try{buildArea(a);}catch(e){}}
  window.WALKFIX=(window.WALKFIX||[]).concat(log);})();
/* 탁자 세트(의자-탁자-의자)를 통째로 한 줄 옮겨 기둥·침대·다른 세트와의 대각선 틈을 없앰 (의자는 그대로 탁자를 향함) */
(function(){const MOVES=[['annex',6,13,0,1],['annex',22,13,0,1],['tavern',6,8,0,-1],['house2',4,6,0,1]],log=[];
  for(const [id,tx,ty,dx,dy] of MOVES){const a=AREAS[id];if(!a)continue;const t=a.objs.find(o=>o.k==='table'&&o.x===tx&&o.y===ty);if(!t)continue;
    const set=[t,...a.objs.filter(o=>o.k==='chair'&&o.y===t.y&&(o.x===t.x-1||o.x===t.x+t.w))];
    const ok=set.every(o=>{for(let j=0;j<o.h;j++)for(let i=0;i<o.w;i++){const x=o.x+i+dx,y=o.y+j+dy;if(solidIn(a,x,y)&&!set.some(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h))return false;if(doorAt(a,x,y))return false;}return true;});
    if(!ok){log.push(id+' set '+tx+','+ty+' 못 옮김');continue;}for(const o of set){o.x+=dx;o.y+=dy;}if(typeof edBlk==='function')edBlk(a);try{buildArea(a);}catch(e){}log.push(id+' set '+tx+','+ty+' → '+(tx+dx)+','+(ty+dy));}
  window.WALKFIX=(window.WALKFIX||[]).concat(log);})();
