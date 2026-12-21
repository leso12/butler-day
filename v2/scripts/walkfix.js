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
