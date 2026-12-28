const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W,H,started=false,won=false,dead=false;
let keys={},mouseX=0,mouseY=0,yaw=0,pitch=0,flash=true,battery=100,last=0;
const player={x:1.5,y:1.5,r:.19};
const map=[
'1111111111111111',
'1000000100000001',
'1011110101111101',
'1000010001000001',
'1111011101011101',
'1001000001000101',
'1011011111110101',
'1001000000000101',
'1011110111110101',
'1000000100010001',
'1011100101011101',
'1000100001000001',
'1110111101111101',
'1000000000000001',
'1111111111111111'];
const sz=map.length, sigils=[{x:2.5,y:10.5,a:false},{x:12.5,y:7.5,a:false},{x:8.5,y:1.5,a:false}];
const enemy={x:13.5,y:13.5,angle:0,stun:0};
function resize(){W=canvas.width=Math.min(innerWidth,1280);H=canvas.height=Math.min(innerHeight,720)}addEventListener('resize',resize);resize();
function block(x,y){return y<0||y>=sz||x<0||x>=map[0].length||map[y|0][x|0]=='1'}
function move(dx,dy){let nx=player.x+dx,ny=player.y+dy;if(!block(nx,player.y))player.x=nx;if(!block(player.x,ny))player.y=ny}
function collect(){for(const s of sigils)if(!s.a&&Math.hypot(s.x-player.x,s.y-player.y)<.55){s.a=true;document.getElementById('count').textContent=sigils.filter(v=>v.a).length+' / 3'}}
function doorOpen(){return sigils.every(s=>s.a)}
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerance)e;});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){yaw+=e.movementX*.0025;pitch=Math.max(-.45,Math.min(.45,pitch-e.movementY*.0018))}});
canvas.addEventListener('click',()=>{if(started&&!dead&&!won)canvas.requestPointerLock()});
document.getElementById('start').onclick=()=>{started=true;document.getElementById('intro').classList.add('hidden');canvas.requestPointerLock();};
document.getElementById('flash').onclick=()=>flash=!flash;
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='e')collect();if(e.key.toLowerCase()==='f')flash=!flash});
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function hasLOS(ax,ay,bx,by){let d=Math.hypot(bx-ax,by-ay),steps=Math.ceil(d*10);for(let i=1;i<steps;i++){let t=i/steps;if(block(ax+(bx-ax)*t,ay+(by-ay)*t))return false}return true}
function update(dt){if(!started||dead||won)return;let sp=(keys.shift?.15:0)+1.25*dt;let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),r=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);move(-Math.sin(yaw)*r*sp+Math.cos(yaw)*f*sp,Math.cos(yaw)*r*sp+Math.sin(yaw)*f*sp);let near=sigils.find(s=>!s.a&&Math.hypot(s.x-player.x,s.y-player.y)<.65);document.getElementById('interact').style.display=near?'block':'none';if(flash){battery-=dt*1.15;if(battery<=0){battery=0;flash=false}}else battery=Math.min(100,battery+dt*.2);document.getElementById('power').style.width=battery+'%';
 // enemy
 let d=dist(enemy,player);enemy.angle=Math.atan2(player.y-enemy.y,player.x-enemy.x);if(d<7&&hasLOS(enemy.x,enemy.y,player.x,player.y)){let chase=Math.min(dt*.72,.025);let ex=enemy.x+Math.cos(enemy.angle)*chase,ey=enemy.y+Math.sin(enemy.angle)*chase;if(!block(ex,enemy.y))enemy.x=ex;if(!block(enemy.x,ey))enemy.y=ey}else{enemy.angle+=Math.sin(performance.now()/2200)*dt*.18;let ex=enemy.x+Math.cos(enemy.angle)*dt*.15,ey=enemy.y+Math.sin(enemy.angle)*dt*.15;if(!block(ex,enemy.y))enemy.x=ex;if(!block(enemy.x,ey))enemy.y=ey}
 if(d<.43){dead=true;document.exitPointerLock?.();document.getElementById('lost').classList.remove('hidden')}
 if(player.x>14.2&&player.y<2){if(doorOpen()){won=true;document.exitPointerLock?.();document.getElementById('won').classList.remove('hidden')}}}
function wallColor(tx,ty,side,dist){let n=(tx*13+ty*37)%5;if(side===1)return`rgb(${35+n*3},${39+n*3},${36+n*2})`;return`rgb(${57+n*4},${55+n*3},${45+n*2})`}
function render(){ctx.fillStyle='#090c0a';ctx.fillRect(0,0,W,H);ctx.fillStyle='#141713';ctx.fillRect(0,H*.5,H=H,H); // ceiling reset below
 H=canvas.height=Math.min(innerHeight,720);
 let horizon=H*.5+pitch*H*.45;ctx.fillStyle='#090b09';ctx.fillRect(0,0,W,horizon);ctx.fillStyle='#171712';ctx.fillRect(0,horizon,W,H-horizon);
 for(let x=0;x<W;x+=2){let angle=yaw+(x/W-.5)*Math.PI*.72;let ray=Math.cos(angle-yaw);let px=player.x,py=player.y,dx=Math.cos(angle),dy=Math.sin(angle),d=0,side=0,tx=0,ty=0;while(d<18){d+=.025;px=player.x+dx*d;py=player.y+dy*d;if(block(px,py)){tx=px|0;ty=py|0;side=(Math.abs(px-(px|0)-.5)>Math.abs(py-(py|0)-.5))?1:0;break}}let pd=d*ray,hh=H/(pd*1.75),top=horizon-hh*.5,bottom=horizon+hh*.5;let fog=Math.max(.08,1-d/11);let col=wallColor(tx,ty,side,d);ctx.globalAlpha=fog;ctx.fillStyle=col;ctx.fillRect(x,top,2,bottom-top);ctx.globalAlpha=1}
 ctx.globalAlpha=1;
 // floor specks
 for(let i=0;i<18;i++){let y=horizon+(i*i*3)%((H-horizon));ctx.fillStyle=`rgba(120,115,90,${.04+i*.002})`;ctx.fillRect((i*137)%W,y,1,1)}
 // sprites
 const sprites=[...sigils.filter(s=>!s.a).map(s=>({x:s.x,y:s.y,type:'sigil'})),{x:enemy.x,y:enemy.y,type:'enemy'}];
 for(const s of sprites){let vx=s.x-player.x,vy=s.y-player.y,distp=Math.sqrt(vx*vx+vy*vy),rel=Math.atan2(vy,vx)-yaw;while(rel<-Math.PI)rel+=Math.PI*2;while(rel>Math.PI)rel-=Math.PI*2;if(Math.abs(rel)<.55){let sx=W*.5+Math.tan(rel)*W*.82,szp=H/(distp*1.75);if(s.type==='sigil'){ctx.fillStyle='#7dd8c1';ctx.globalAlpha=Math.max(.15,1-distp/8);ctx.beginPath();ctx.moveTo(sx, horizon-szp*.15);ctx.lineTo(sx-szp*.12,horizon+szp*.3);ctx.lineTo(sx+szp*.12,horizon+szp*.3);ctx.closePath();ctx.fill();ctx.globalAlpha=1}else{ctx.save();ctx.translate(sx,horizon);ctx.fillStyle='#090909';ctx.beginPath();ctx.ellipse(0,0,szp*.16,szp*.35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9d6c2';ctx.beginPath();ctx.arc(0,-szp*.25,szp*.11,0,7);ctx.fill();ctx.fillStyle='#4a0505';ctx.beginPath();ctx.arc(-szp*.04,-szp*.27,szp*.018,0,7);ctx.arc(szp*.04,-szp*.27,szp*.018,0,7);ctx.fill();ctx.restore()}}}
 if(flash){let g=ctx.createRadialGradient(W*.5,H*.5,20,W*.5,H*.5,W*.42);g.addColorStop(0,'rgba(255,248,205,.08)');g.addColorStop(.55,'rgba(255,248,205,.025)');g.addColorStop(1,'rgba(0,0,0,.25)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}}
function loop(t){let dt=Math.min((t-last)/1000,.04)||0;last=t;update(dt);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
