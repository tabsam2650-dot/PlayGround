(() => {
  const canvas = document.querySelector('#scene'), ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const ui = { home: $('homePanel'), hud: $('raceHud'), touch: $('touchControls'), desktop: $('desktopControls'), pause: $('pausePanel'), finish: $('finishPanel'), garage: $('garagePanel'), coins: $('coins'), speed: $('speed'), gear: $('gear'), lap: $('lap'), position: $('position'), time: $('raceTime'), progress: $('progressBar'), nitro: $('nitroBar'), countdown: $('countdown'), toast: $('toast') };
  const save = (key, fallback) => { try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } };
  const data = { credits: save('ns-credits', 1250), paint: save('ns-paint', '#f44265'), upgrade: save('ns-upgrade', 0), best: save('ns-best', 0) };
  const colors = ['#f44265', '#28d6ff', '#ffc34a'];
  let W = 0, H = 0, dpr = 1, mode = 'home', last = 0, sceneTime = 0, distance = 0, elapsed = 0, speed = 0, lane = 0, nitro = 1, boostHeld = false, steering = 0, countdownStart = 0, toastTimer = 0, soundOn = true, shake = 0, flash = 0, traffic = [], rivals = [], particles = [], giftClaimed = false, previousRoadOffset = 0;
  const raceLength = 3900;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  function resize() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.8); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener('resize', resize); resize();
  function roadPoint(y, t = sceneTime) { const horizon = H * .39; const p = clamp((y - horizon) / (H - horizon), 0, 1); const spread = Math.pow(p, 1.32); const bend = Math.sin(t * .16) * .115 + Math.sin(t * .071 + 1.8) * .15; return { center: W * (.5 + bend * spread), half: W * (.045 + .46 * spread), p }; }
  function polygon(points, fill, stroke, lineWidth = 1) { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); } }
  function drawBackground(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, H * .6); sky.addColorStop(0, '#0a1228'); sky.addColorStop(.48, '#392854'); sky.addColorStop(.77, '#e25f74'); sky.addColorStop(1, '#f7a66d'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // Tiny city lights and stars
    for (let i = 0; i < 55; i++) { const x = ((i * 193 + 37) % Math.max(W, 1)), y = (i * 83 + 18) % Math.max(H * .32, 1); ctx.globalAlpha = .25 + .6 * (Math.sin(t * .9 + i) * .5 + .5); ctx.fillStyle = i % 6 ? '#c6eaff' : '#ffb96b'; ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1); } ctx.globalAlpha = 1;
    const sunX = W * .71, sunY = H * .37, r = Math.min(W, H) * .105; const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, r * 1.8); glow.addColorStop(0, '#ffbb8155'); glow.addColorStop(1, '#ff8c2500'); ctx.fillStyle = glow; ctx.fillRect(sunX-r*2, sunY-r*2, r*4, r*4); ctx.fillStyle = '#ffd3a1'; ctx.beginPath(); ctx.arc(sunX, sunY, r, Math.PI, Math.PI * 2); ctx.fill();
    // Distant mountain silhouettes
    polygon([[0,H*.47],[0,H*.39],[W*.08,H*.31],[W*.17,H*.39],[W*.26,H*.29],[W*.4,H*.41],[W*.54,H*.32],[W*.67,H*.4],[W*.8,H*.28],[W*.91,H*.39],[W,H*.32],[W,H*.48]], '#34294b');
    polygon([[0,H*.47],[0,H*.42],[W*.11,H*.39],[W*.2,H*.43],[W*.34,H*.36],[W*.45,H*.43],[W*.58,H*.37],[W*.7,H*.43],[W*.88,H*.36],[W,H*.42],[W,H*.48]], '#27243e');
    // Neon-lit city skyline
    const horizon = H * .44; let x = 0; let n = 0; while (x < W) { const bw = 15 + ((n * 29) % 36), bh = H * (.045 + ((n * 31) % 90) / 1000); const top = horizon - bh; ctx.fillStyle = n % 3 ? '#171c35' : '#20203e'; ctx.fillRect(x, top, bw, bh + 8); ctx.fillStyle = n % 4 === 0 ? '#ff9d6c' : '#6bdff4'; for (let wy = top + 8; wy < horizon; wy += 9) for (let wx = x + 4; wx < x + bw - 3; wx += 8) if (((wx + wy + n) % 5) > 1) { ctx.globalAlpha = .45 + ((n + wy) % 4) * .12; ctx.fillRect(wx, wy, 2, 3); } ctx.globalAlpha = 1; x += bw + 3; n++; }
    const road = roadPoint(H*.45, t); ctx.fillStyle = '#323345'; ctx.fillRect(0, H*.44, W, H*.1); ctx.fillStyle = '#f56885'; ctx.fillRect(0, H*.444, W, Math.max(1,H*.003));
  }
  function roadWidthAt(p) { return W * (.045 + .46 * p); }
  function drawRoad(t, offset) {
    const horizon = H * .39;
    // ground plane
    ctx.fillStyle = '#172c35'; ctx.fillRect(0, horizon, W, H-horizon);
    // roadside scrolling bands, road shoulders and asphalt perspective
    for (let i = 0; i < 34; i++) {
      const p1 = i / 34, p2 = (i+1) / 34, y1 = horizon + p1 * (H-horizon), y2 = horizon + p2 * (H-horizon);
      const a = roadPoint(y1, t + offset*.00002), b = roadPoint(y2, t + offset*.00002), phase = (i + Math.floor(offset / 45)) % 2;
      polygon([[0,y1],[W,y1],[W,y2],[0,y2]], phase ? '#193b3b' : '#1b3437');
      polygon([[a.center-a.half*1.12,y1],[a.center+a.half*1.12,y1],[b.center+b.half*1.12,y2],[b.center-b.half*1.12,y2]], phase ? '#e4a4a1' : '#f4c79a');
      polygon([[a.center-a.half,y1],[a.center+a.half,y1],[b.center+b.half,y2],[b.center-b.half,y2]], '#2b2d38');
      // edge stripes
      const stripe = phase ? '#f55f78' : '#f3d5c4';
      polygon([[a.center-a.half,y1],[a.center-a.half*.965,y1],[b.center-b.half*.965,y2],[b.center-b.half,y2]], stripe);
      polygon([[a.center+a.half*.965,y1],[a.center+a.half,y1],[b.center+b.half,y2],[b.center+b.half*.965,y2]], stripe);
      // lane markers; broken dashes pass under camera
      if ((i + Math.floor(offset / 80)) % 3 === 0) { for (const div of [-1/3,1/3]) { const x1 = a.center + a.half * div, x2 = b.center + b.half * div, thickness1 = Math.max(1, p1 * 4), thickness2 = Math.max(1, p2 * 4); polygon([[x1-thickness1,y1],[x1+thickness1,y1],[x2+thickness2,y2],[x2-thickness2,y2]], '#dad8d0b8'); } }
    }
    // glowing edge reflectors
    for (let i=0;i<13;i++) { let p = ((i/13 + (offset/900)%1)%1); p = p*p; const y = horizon + p*(H-horizon), q=roadPoint(y,t+offset*.00002), size=2+p*9; for(const side of [-1,1]) { const x=q.center + side*q.half*1.08; ctx.globalAlpha=.25+p*.7; ctx.fillStyle=side<0?'#ff6683':'#7aeaff'; ctx.shadowColor=ctx.fillStyle; ctx.shadowBlur=size*2; ctx.fillRect(x-size/2,y-size/2,size,size); ctx.shadowBlur=0; } } ctx.globalAlpha=1;
    // roadside lamps
    for(let i=0;i<7;i++){let p=((i/7+(offset/1500)%1)%1);p=p*p; const y=horizon+p*(H-horizon), q=roadPoint(y,t+offset*.00002), s=2+p*5; for(const side of [-1,1]){const x=q.center+side*q.half*1.26;ctx.strokeStyle='#526278';ctx.lineWidth=Math.max(1,p*3);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-s*8);ctx.stroke();ctx.fillStyle='#baf6ff';ctx.shadowColor='#5ee8ff';ctx.shadowBlur=10*p;ctx.fillRect(x-s,y-s*8,s*2,s);ctx.shadowBlur=0;}}
  }
  function drawCar(x, y, scale, color, isPlayer, lean=0) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(lean); ctx.scale(scale,scale);
    // shadow + ground glow
    const glow = ctx.createRadialGradient(0,8,4,0,8,88); glow.addColorStop(0,isPlayer?color+'88':'#f7436870'); glow.addColorStop(1,'#00000000'); ctx.fillStyle=glow; ctx.fillRect(-100,-35,200,100);
    ctx.fillStyle='#050812b9'; ctx.beginPath(); ctx.ellipse(0,19,73,23,0,0,Math.PI*2); ctx.fill();
    // wheels
    ctx.fillStyle='#090c14'; for(const wx of [-48,48]) for(const wy of [-1,23]) { ctx.beginPath();ctx.roundRect(wx-13,wy-11,26,31,6);ctx.fill();ctx.fillStyle='#46505c';ctx.fillRect(wx-3,wy-9,6,27);ctx.fillStyle='#090c14'; }
    // body silhouette
    polygon([[-76,12],[-70,-8],[-49,-17],[-34,-39],[-14,-48],[31,-45],[48,-28],[68,-19],[78,-2],[73,17],[55,26],[-59,26]], color);
    // lower bumper and side skirt
    polygon([[-74,11],[-57,19],[57,19],[75,8],[70,25],[51,30],[-53,30],[-73,23]], isPlayer?'#9d1d3b':'#841d39');
    // hood and fenders
    polygon([[-65,-7],[-43,-15],[-27,-35],[-10,-39],[0,-34],[-3,-12]], isPlayer?'#ff6b82':'#e8576c');
    polygon([[3,-34],[25,-38],[42,-26],[62,-17],[68,-7],[20,-10]], isPlayer?'#e93c60':'#c72e4e');
    // windshield / roof
    polygon([[-34,-17],[-22,-35],[-9,-41],[23,-38],[39,-23],[34,-15]], '#17283d');
    polygon([[-29,-19],[-19,-34],[-10,-37],[-7,-19]], '#5acbe0a8');
    polygon([[-3,-19],[-4,-37],[20,-35],[33,-21]], '#a8edff9c');
    ctx.strokeStyle='#f2fdff6e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,-37);ctx.lineTo(-1,-17);ctx.stroke();
    // racing stripe
    polygon([[7,-32],[13,-34],[19,-17],[12,-16]], isPlayer?'#fff0de':'#ffb4b8');
    // mirrors, lights, grille
    ctx.fillStyle='#f6fbff';ctx.shadowColor='#ff5571';ctx.shadowBlur=13;ctx.fillRect(-68,-7,13,5);ctx.fillRect(57,-7,13,5);ctx.shadowBlur=0;
    ctx.fillStyle='#151a24';ctx.fillRect(-17,6,34,7);ctx.fillStyle='#090b12';ctx.fillRect(-12,7,24,4);
    ctx.fillStyle='#e6f1ff';ctx.fillRect(-55,-17,10,3);ctx.fillRect(47,-17,10,3);
    // spoiler and decals
    ctx.fillStyle='#141a28';ctx.fillRect(-49,-37,3,13);ctx.fillRect(48,-36,3,12);ctx.fillRect(-57,-40,116,4);
    ctx.fillStyle='#eaf9ff';ctx.font='bold 7px sans-serif';ctx.fillText('KITSUNE',-11,4);
    if(isPlayer){ctx.fillStyle='#fff';ctx.globalAlpha=.8;ctx.fillRect(-37,22,23,2);ctx.globalAlpha=1;}
    ctx.restore();
  }
  function drawScenery(t, offset) {
    for(let i=0;i<12;i++){let p=((i/12+(offset/1800)%1)%1);p=p*p;const y=H*.39+p*(H*.61),q=roadPoint(y,t+offset*.00002),scale=.08+p*.8;for(const side of [-1,1]){const x=q.center+side*q.half*(1.13+scale*.16); const h=42*scale,w=25*scale;ctx.fillStyle='#101b2b';ctx.fillRect(x-w*.12,y-h*.55,w*.24,h*.55);polygon([[x-w*.65,y-h*.22],[x,y-h],[x+w*.65,y-h*.22]],i%2?'#173e46':'#1e3746');polygon([[x-w*.54,y-h*.43],[x,y-h*1.15],[x+w*.54,y-h*.43]],'#234c52');if(i%3===0){ctx.globalAlpha=.65;ctx.fillStyle='#ff627f';ctx.shadowColor='#ff627f';ctx.shadowBlur=8*scale;ctx.fillRect(x-w*.7,y-h*.26,w*1.4,Math.max(1,2*scale));ctx.shadowBlur=0;ctx.globalAlpha=1;}}}
    // overhead illuminated signs
    for(let i=0;i<2;i++){let p=((i/2+(offset/4600)%1)%1);p=p*p;if(p<.035)continue;const y=H*.39+p*(H*.5),q=roadPoint(y,t+offset*.00002),width=q.half*1.6,height=8+p*18;ctx.strokeStyle='#4a5b6d';ctx.lineWidth=2+p*4;ctx.beginPath();ctx.moveTo(q.center-q.half*.72,y);ctx.lineTo(q.center-q.half*.72,y-height*2);ctx.lineTo(q.center+q.half*.72,y-height*2);ctx.lineTo(q.center+q.half*.72,y);ctx.stroke();ctx.fillStyle='#0d1e32';ctx.fillRect(q.center-width/2,y-height*2,width,height);ctx.strokeStyle='#53dfff';ctx.strokeRect(q.center-width/2,y-height*2,width,height);ctx.fillStyle='#d9fbff';ctx.font=`bold ${Math.max(5,height*.48)}px sans-serif`;ctx.textAlign='center';ctx.fillText('TOKYO  →',q.center,y-height*1.3);ctx.textAlign='left';}
  }
  function drawTraffic(){for(const car of [...traffic,...rivals]){const z=clamp(car.z,0,1),y=H*.39+Math.pow(z,1.65)*H*.61,road=roadPoint(y),x=road.center+car.lane*road.half*.66;drawCar(x,y, .1+z*.53,car.color,false,car.lean||0);}}
  function drawParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;ctx.globalAlpha=clamp(p.life/.35,0,1);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size);if(p.life<=0)particles.splice(i,1);}ctx.globalAlpha=1;}
  function render(now){const dt=Math.min((now-last)/1000||0,.05);last=now;sceneTime+=dt; if(mode==='race'&&!countdownStart){updateRace(dt);} else if(mode==='race'&&countdownStart){const remain=3.3-(performance.now()-countdownStart)/1000;if(remain>0){ui.countdown.textContent=Math.ceil(remain);ui.countdown.classList.remove('hidden');}else{countdownStart=0;ui.countdown.classList.add('hidden');}} else if(mode==='home'||mode==='garage'){speed=0;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);drawBackground(sceneTime);const visualOffset=mode==='race'?distance:sceneTime*180;drawRoad(sceneTime,visualOffset);drawScenery(sceneTime,visualOffset);if(mode==='race')drawTraffic();
    const playerY=H*(W/H<1.15?.72:.79),road=roadPoint(playerY,sceneTime+visualOffset*.00002);let playerX=road.center+lane*road.half*.62;if(mode!=='race')playerX=W*.67;
    if(mode==='race'){const look=clamp((playerY-H*.39)/(H*.61),.1,.9),perspectiveLane=lane*(.045+.46*Math.pow(look,1.32))/.46;playerX=road.center+perspectiveLane*road.half*.58;}
    drawCar(playerX,playerY,Math.min(W/920,H/600)*1.08,data.paint, true, mode==='race'?steering*.055:Math.sin(sceneTime*.8)*.012);
    if(mode==='race'&&boostHeld&&nitro>0){for(let i=0;i<2;i++)particles.push({x:playerX+rand(-48,48),y:playerY+rand(19,31),vx:rand(-90,90),vy:rand(70,240),life:.35,size:rand(2,6),color:Math.random()>.5?'#7beaff':'#ffd281'});}
    drawParticles(dt);if(shake>0){shake=Math.max(0,shake-dt*2);canvas.style.transform=`translate(${rand(-4,4)*shake}px,${rand(-3,3)*shake}px)`;}else canvas.style.transform='';if(flash>0){flash=Math.max(0,flash-dt*1.8);ctx.fillStyle=`rgba(255,255,255,${flash*.25})`;ctx.fillRect(0,0,W,H);}requestAnimationFrame(render);
  }
  function spawnTraffic(){traffic=[];rivals=[{z:.12,lane:-.52,speed:188,color:'#5ed9e6'},{z:.3,lane:.52,speed:198,color:'#ffc34a'},{z:.48,lane:-.78,speed:193,color:'#8c78db'}];for(let i=0;i<6;i++)traffic.push({z:rand(.08,.5),lane:rand(-.82,.82),speed:rand(115,210),color:['#34bfcb','#e8a448','#8c78db','#e8e6df','#36b879'][i%5],passed:false});}
  function updateRace(dt){if(mode!=='race')return;elapsed+=dt;const boosting=boostHeld&&nitro>0;const maxSpeed=192+data.upgrade*12;const target=boosting?Math.min(300,maxSpeed+80):maxSpeed;speed+=(target-speed)*(1-Math.exp(-dt*(boosting?2:1.1)));if(!boosting)speed=Math.max(112,speed);nitro=clamp(nitro+(boosting?-.35:.075)*dt,0,1);lane=clamp(lane+steering*dt*1.65,-.94,.94);distance+=speed/3.6*dt;ui.speed.textContent=Math.round(speed);ui.gear.textContent=String(clamp(Math.floor(speed/52),1,6));const lapNo=Math.min(3,Math.floor(distance/(raceLength/3))+1);ui.lap.innerHTML=`${lapNo}<small>/3</small>`;ui.time.textContent=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(Math.floor(elapsed%60)).padStart(2,'0')}`;ui.progress.style.width=`${clamp(distance/raceLength*100,0,100)}%`;ui.nitro.style.width=`${nitro*100}%`;
    for(const car of rivals){car.z-=(speed-car.speed)*dt/420;if(car.z<-.14){car.z=rand(.88,1.35);car.lane=rand(-.86,.86);car.speed=rand(175,210);}}
    for(const car of traffic){car.z-=(speed-car.speed)*dt/320; // relative motion: slower traffic falls behind as you pass
      if(car.z<.12&&!car.passed){if(Math.abs(car.lane-lane)<.3){speed=Math.max(65,speed-52);shake=.9;flash=.8;car.z=.25;car.lane=rand(-.9,.9);showToast('TRAFFIC HIT  ·  STAY SHARP');}else{car.passed=true;}}
      if(car.z<-.16){car.z=rand(.95,1.4);car.lane=rand(-.9,.9);car.speed=rand(120,215);car.passed=false;}
    }
    if(distance>=raceLength)finishRace();
  }
  function showToast(text){ui.toast.textContent=text;ui.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),1800);}
  function updateCoins(){ui.coins.textContent=data.credits.toLocaleString();localStorage.setItem('ns-credits',JSON.stringify(data.credits));}
  function startRace(){mode='race';document.querySelector('#game').classList.add('racing');distance=0;elapsed=0;speed=85;lane=0;nitro=1;boostHeld=false;steering=0;spawnTraffic();ui.home.classList.add('hidden');ui.pause.classList.add('hidden');ui.finish.classList.add('hidden');ui.garage.classList.add('hidden');ui.hud.classList.remove('hidden');ui.touch.classList.remove('hidden');if(innerWidth>760)ui.desktop.classList.remove('hidden');countdownStart=performance.now();}
  function finishRace(){mode='finish';document.querySelector('#game').classList.remove('racing');countdownStart=0;ui.countdown.classList.add('hidden');ui.touch.classList.add('hidden');ui.desktop.classList.add('hidden');ui.hud.classList.add('hidden');const won=elapsed<75, reward=won?320:220;data.credits+=reward;updateCoins();const timeMs=elapsed*1000;if(!data.best||timeMs<data.best){data.best=timeMs;localStorage.setItem('ns-best',JSON.stringify(data.best));} $('finishTitle').innerHTML=won?'NICE<br><em>DRIVE.</em>':'RACE<br><em>COMPLETE.</em>'; $('finishCopy').textContent=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(Math.floor(elapsed%60)).padStart(2,'0')}  ·  PERSONAL BEST ${String(Math.floor(data.best/60000)).padStart(2,'0')}:${String(Math.floor(data.best/1000%60)).padStart(2,'0')}`;$('reward').textContent=reward;ui.finish.classList.remove('hidden');}
  function pauseRace(){if(mode!=='race'||countdownStart)return;mode='paused';boostHeld=false;ui.pause.classList.remove('hidden');ui.touch.classList.add('hidden');ui.desktop.classList.add('hidden');}
  function resumeRace(){if(mode!=='paused')return;mode='race';ui.pause.classList.add('hidden');ui.touch.classList.remove('hidden');if(innerWidth>760)ui.desktop.classList.remove('hidden');}
  function garage(open){ui.garage.classList.toggle('hidden',!open);if(open){mode='garage';document.querySelector('#game').classList.remove('racing');ui.home.classList.add('hidden');}else{mode='home';ui.home.classList.remove('hidden');}}
  $('raceBtn').addEventListener('click',startRace);$('againBtn').addEventListener('click',startRace);$('pauseBtn').addEventListener('click',pauseRace);$('resumeBtn').addEventListener('click',resumeRace);$('quitBtn').addEventListener('click',()=>{mode='home';document.querySelector('#game').classList.remove('racing');ui.pause.classList.add('hidden');ui.hud.classList.add('hidden');ui.home.classList.remove('hidden');});$('homeBtn').addEventListener('click',()=>{mode='home';document.querySelector('#game').classList.remove('racing');ui.finish.classList.add('hidden');ui.home.classList.remove('hidden');});$('garageBtn').addEventListener('click',()=>garage(true));$('closeGarage').addEventListener('click',()=>garage(false));
  $('earnBtn').addEventListener('click',()=>{if(giftClaimed){showToast('DAILY DROP ALREADY COLLECTED');return;}giftClaimed=true;data.credits+=100;updateCoins();showToast('DAILY DROP  ·  +100 CR');});
  document.querySelectorAll('.paint').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.paint').forEach(x=>x.classList.remove('active'));b.classList.add('active');data.paint=b.dataset.paint;localStorage.setItem('ns-paint',JSON.stringify(data.paint));showToast('FRESH PAINT  ·  LOOKS FAST');}));
  $('upgradeBtn').addEventListener('click',()=>{const cost=500+data.upgrade*500;if(data.upgrade>=3){showToast('ENGINE FULLY TUNED');return;}if(data.credits<cost){showToast('NOT ENOUGH CREDITS');return;}data.credits-=cost;data.upgrade++;localStorage.setItem('ns-upgrade',JSON.stringify(data.upgrade));updateCoins();$('upgradeBtn').innerHTML=data.upgrade>=3?'MAX LEVEL':'UPGRADE <b>'+(500+data.upgrade*500)+' CR</b>';showToast('ENGINE TUNED  ·  +12 KM/H');});
  $('soundBtn').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♫':'♪';showToast(soundOn?'AUDIO ON':'AUDIO OFF');});
  const keyMap={ArrowLeft:-1,a:-1,ArrowRight:1,d:1};let keys={};addEventListener('keydown',e=>{if(keyMap[e.key]!==undefined){e.preventDefault();keys[e.key]=true;steering=Object.values(keys).some((v)=>v&&[-1,1].includes(v))? (Object.entries(keys).reduce((sum,[k,v])=>sum+(v?(keyMap[k]||0):0),0)):0;}if(e.code==='Space'){e.preventDefault();boostHeld=true;}if(e.key==='Escape'||e.key==='p'){if(mode==='race')pauseRace();else if(mode==='paused')resumeRace();}});addEventListener('keyup',e=>{keys[e.key]=false;steering=Object.entries(keys).reduce((sum,[k,v])=>sum+(v?(keyMap[k]||0):0),0);if(e.code==='Space')boostHeld=false;});
  document.querySelectorAll('[data-control]').forEach(button=>{const control=button.dataset.control;const down=e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);if(control==='left')steering=-1;if(control==='right')steering=1;if(control==='boost')boostHeld=true;};const up=e=>{e.preventDefault();if(control==='boost')boostHeld=false;else if((control==='left'&&steering<0)||(control==='right'&&steering>0))steering=0;};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);});
  updateCoins();document.querySelector(`.paint[data-paint="${data.paint}"]`)?.classList.add('active');if(data.upgrade>0)$('upgradeBtn').innerHTML=data.upgrade>=3?'MAX LEVEL':'UPGRADE <b>'+(500+data.upgrade*500)+' CR</b>';requestAnimationFrame(render);
})();
