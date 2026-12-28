const c=document.getElementById('game'),x=c.getContext('2d');
let W,H,started=false,crashed=false,last=0,speed=0,score=0,distance=0,lane=0,targetLane=0,shake=0,flash=0,combo=1;
const cars=[];const stars=[];
function resize(){W=c.width=Math.min(innerWidth,1280);H=c.height=Math.min(innerHeight,720);for(let i=0;i<100;i++)stars[i]={x:Math.random()*W,y:Math.random()*H,z:Math.random()*.8+.2}}addEventListener('resize',resize);resize();
const keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function button(id,key){const b=document.getElementById(id);const on=e=>{e.preventDefault();keys[key]=true};const off=e=>{e.preventDefault();keys[key]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off)}button('left','arrowleft');button('right','arrowright');button('brake','arrowdown');
document.getElementById('start').onclick=()=>{started=true;document.getElementById('menu').classList.add('hidden');spawn()};
function spawn(){cars.length=0;for(let i=0;i<7;i++)cars.push({lane:(Math.random()*5|0)-2,z:3+i*.55,color:['#ef3d73','#31dcdb','#f5b642','#9a52f0','#f2f2f2'][i%5],passed:false})}
function roadX(z,lane){const horizon=W*.5,roadBottom=W*.31,spread=(H*.7)*(1/(z+.3));return horizon+lane*(roadBottom*(.15+.85*Math.min(z/10,1)))}
function drawRoad(){const horizon=H*.36,xoff=(distance*13)%55;let grad=x.createLinearGradient(0,horizon,0,H);grad.addColorStop(0,'#10092a');grad.addColorStop(.55,'#090c20');grad.addColorStop(1,'#02040d');x.fillStyle=grad;x.fillRect(0,0,W,H);
 // sky glow
let g=x.createRadialGradient(W*.5,horizon,10,W*.5,horizon,W*.45);g.addColorStop(0,'rgba(64,36,150,.55)');g.addColorStop(.55,'rgba(17,17,68,.18)');g.addColorStop(1,'transparent');x.fillStyle=g;x.fillRect(0,0,W,horizon+100);
 // skyline
for(let i=0;i<25;i++){let sx=i*W/24,b=(i*37)%30+35;let sh=H*.09+b*.5;x.fillStyle=i%3?'#09091b':'#11102a';x.fillRect(sx,horizon-sh,W/26,sh);if(i%4===0){x.fillStyle='#f145b8';for(let j=0;j<3;j++)x.fillRect(sx+5,horizon-sh+8+j*12,3,2)}}
 // sun
x.fillStyle='#f555bb';x.beginPath();x.arc(W*.5,horizon-70,55,0,7);x.fill();x.fillStyle='#08091d';for(let i=0;i<5;i++)x.fillRect(W*.5-56,horizon-92+i*22,112,7);
 // road
x.fillStyle='#11152b';x.beginPath();x.moveTo(W*.5-45,horizon);x.lineTo(W*.5+45,horizon);x.lineTo(W*.82,H);x.lineTo(W*.18,H);x.fill();
 // road strips
for(let i=0;i<18;i++){let z=((i/18*8+distance*.25)%8);let p1=z/8,p2=(z+.16)/8;if(p2>1)continue;let y1=horizon+(H-horizon)*p1*p1,y2=horizon+(H-horizon)*p2*p2;let w1=45+(W*.32-45)*p1*p1,w2=45+(W*.32-45)*p2*p2;for(let lane=-2;lane<=2;lane++){if(lane===0)continue;let lx1=W*.5+(lane*.18)*(w1*2),lx2=W*.5+(lane*.18)*(w2*2);x.fillStyle=lane%2?'#36cde8':'#ff4fd8';x.fillRect(lx1-2,y1,4,y2-y1)}}
 // barriers
x.fillStyle='#ff3dd1';for(let i=0;i<14;i++){let p=((i/14+distance*.08)%1),q=p*p,y=horizon+(H-horizon)*q,w=45+(W*.32-45)*q;x.fillRect(W*.5-w-14,y,10,4);x.fillRect(W*.5+w+4,y,10,4)}
 // neon curb
x.strokeStyle='#18e8ff';x.lineWidth=3;x.beginPath();x.moveTo(W*.5-45,horizon);x.lineTo(W*.18,H);x.stroke();x.strokeStyle='#ff39c8';x.beginPath();x.moveTo(W*.5+45,horizon);x.lineTo(W*.82,H);x.stroke();}
function drawCar(cx,cy,w,h,color,player=false){x.save();x.translate(cx,cy);if(!player){};x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(0,h*.35,w*.7,h*.12,0,0,7);x.fill();x.fillStyle=color;x.beginPath();x.moveTo(-w*.48,h*.28);x.lineTo(-w*.38,-h*.12);x.lineTo(-w*.19,-h*.42);x.lineTo(w*.19,-h*.42);x.lineTo(w*.38,-h*.12);x.lineTo(w*.48,h*.28);x.closePath();x.fill();x.fillStyle='#101527';x.beginPath();x.moveTo(-w*.18,-h*.28);x.lineTo(w*.18,-h*.28);x.lineTo(w*.29,-h*.03);x.lineTo(-w*.29,-h*.03);x.fill();x.fillStyle='#ff294f';x.fillRect(-w*.34,h*.12,w*.18,h*.07);x.fillRect(w*.16,h*.12,w*.18,h*.07);if(player){x.fillStyle='#45dfff';x.fillRect(-w*.38,h*.22,w*.76,h*.05)}x.restore()}
function update(dt){if(!started||crashed)return;let brake=keys.s||keys.arrowdown||keys.brake;if(brake)speed=Math.max(0,speed-dt*55);else speed=Math.min(220,speed+dt*18);distance+=speed*dt*.012;if(keys.a||keys.arrowleft)lane-=dt*2.5;if(keys.d||keys.arrowright)lane+=dt*2.5;lane=Math.max(-2.35,Math.min(2.35,lane));targetLane=lane;
 for(const car of cars){car.z-=dt*(.48+speed/260*.72);if(car.z<.25){car.z+=7;car.lane=(Math.random()*5|0)-2;car.passed=false;score+=100*combo}if(car.z<1.3&&!car.passed&&Math.abs(car.lane-lane)<.75){car.passed=true;if(Math.abs(car.lane-lane)<.42){crashed=true;shake=20;document.getElementById('crash').classList.remove('hidden');document.getElementById('finalScore').textContent=Math.floor(score)+' POINTS'}else{combo=Math.min(5,combo+1);score+=250*combo;document.getElementById('warning').style.opacity=1;document.getElementById('warning').style.transform='translateX(-50%) scale(1)';setTimeout(()=>document.getElementById('warning').style.opacity=0,350)}}}
 score+=speed*dt*.18;document.getElementById('kmh').textContent=Math.floor(speed);document.getElementById('points').textContent=Math.floor(score).toString().padStart(6,'0');document.getElementById('combo').textContent='×'+combo+' COMBO';document.getElementById('combo').style.opacity=combo>1?1:0}
function render(){x.save();if(shake>0){x.translate((Math.random()-5)*shake*.1,(Math.random()-5)*shake*.1);shake*=.85}drawRoad();
 let sorted=[...cars].sort((a,b)=>b.z-a.z);for(const car of sorted){if(car.z<.2||car.z>10)continue;let p=1-Math.min(car.z/10,1),y=H*.36+(H*.67-H*.36)*p*p,scale=.12+p*.9,cy=y+scale*20,cx=W*.5+car.lane*(W*.12+W*.22*p);drawCar(cx,cy,45*scale,95*scale,car.color)}
 let playerY=H*.82,playerScale=1.05,cx=W*.5+lane*(W*.115);drawCar(cx,playerY,78*1.05,145*1.05,'#e8efff',true);
 x.restore();requestAnimationFrame(loop)}
function loop(t){let dt=Math.min((t-last)/1000,.035)||0;last=t;update(dt);render()}spawn();requestAnimationFrame(loop);
