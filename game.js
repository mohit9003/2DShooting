
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const healthEl = document.getElementById('health');
const bestEl = document.getElementById('best');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');

let W = 1000, H = 620;
function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * devicePixelRatio);
  canvas.height = Math.floor(rect.height * devicePixelRatio);
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
}
window.addEventListener('resize', resize);
resize();


let keys = {};
let mouse = {x: W/2, y: H/2, down:false};
let running = false;
let paused = false;
let lastTs = 0;
let score = 0;
let best = parseInt(localStorage.getItem('deadshot_best')||'0');
bestEl.textContent = 'Best: ' + best;


const player = {x: W/2, y: H/2, r: 14, speed: 220, health: 100};


let bullets = [];
let enemies = [];


function rand(min,max){return Math.random()*(max-min)+min}
function distance(a,b){const dx=a.x-b.x, dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy)}


window.addEventListener('keydown', e=>{keys[e.key.toLowerCase()]=true});
window.addEventListener('keyup', e=>{keys[e.key.toLowerCase()]=false});
canvas.addEventListener('mousemove', e=>{
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left);
  mouse.y = (e.clientY - rect.top);
});
canvas.addEventListener('mousedown', e=>{mouse.down=true});
canvas.addEventListener('mouseup', e=>{mouse.down=false});


canvas.addEventListener('touchstart', e=>{
  mouse.down=true; 
  const t=e.touches[0];
  const r=canvas.getBoundingClientRect(); 
  mouse.x=t.clientX-r.left; 
  mouse.y=t.clientY-r.top
});
canvas.addEventListener('touchmove', e=>{
  const t=e.touches[0];
  const r=canvas.getBoundingClientRect(); 
  mouse.x=t.clientX-r.left; 
  mouse.y=t.clientY-r.top
});
canvas.addEventListener('touchend', e=>{mouse.down=false});


let shootCooldown = 0;

function spawnEnemy() {
  const edge = Math.floor(rand(0,4));
  let x,y;
  if(edge===0){x = rand(-50, W+50); y = -40}
  else if(edge===1){x = rand(-50, W+50); y = H+40}
  else if(edge===2){x=-40; y=rand(-50,H+50)}
  else {x = W+40; y = rand(-50,H+50)}
  enemies.push({x,y,r:12,spd:rand(40,90),hp:1 + Math.floor(score/10)})
}

function update(dt){
  if(paused) return;

 
  let dx=0, dy=0;
  if(keys['w']||keys['arrowup']) dy-=1;
  if(keys['s']||keys['arrowdown']) dy+=1;
  if(keys['a']||keys['arrowleft']) dx-=1;
  if(keys['d']||keys['arrowright']) dx+=1;
  const len = Math.hypot(dx,dy)||1;
  player.x += (dx/len)*player.speed*dt;
  player.y += (dy/len)*player.speed*dt;
  player.x = Math.max(20, Math.min(W-20, player.x));
  player.y = Math.max(20, Math.min(H-20, player.y));

  
  shootCooldown -= dt;
  if(mouse.down && shootCooldown <= 0){
    const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    bullets.push({
      x: player.x + Math.cos(angle)*player.r,
      y: player.y + Math.sin(angle)*player.r,
      vx: Math.cos(angle)*520,
      vy: Math.sin(angle)*520,
      life:1.6
    });
    shootCooldown = 0.12;
  }

  bullets.forEach(b=>{b.x += b.vx*dt; b.y += b.vy*dt; b.life -= dt});
  bullets = bullets.filter(b => b.life>0);


  enemies.forEach(e=>{
    const ang = Math.atan2(player.y - e.y, player.x - e.x);
    e.x += Math.cos(ang)*e.spd*dt;
    e.y += Math.sin(ang)*e.spd*dt;
  });

  for(let i = enemies.length-1; i>=0; i--){
    const e = enemies[i];
    for(let j = bullets.length-1; j>=0; j--){
      const b = bullets[j];
      const d = Math.hypot(e.x-b.x, e.y-b.y);
      if(d < e.r + 4){
        bullets.splice(j,1);
        e.hp -= 1;
        if(e.hp <= 0){
          enemies.splice(i,1);
          score += 1;
          scoreEl.textContent = 'Score: ' + score;
          if(score > best){
            best = score; 
            localStorage.setItem('deadshot_best', best);
            bestEl.textContent = 'Best: ' + best;
          }
        }
        break;
      }
    }
  }


  for(let i=enemies.length-1; i>=0; i--){
    const e = enemies[i];
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if(d < e.r + player.r){
      enemies.splice(i,1);
      player.health -= 12;
      healthEl.textContent = 'Health: ' + player.health;
      if(player.health <= 0) {running=false}
    }
  }

  if(Math.random() < dt * (0.9 + score*0.03)) spawnEnemy();
}

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#071022';
  ctx.fillRect(0,0,W,H);

 
  bullets.forEach(b=>{
    ctx.beginPath(); 
    ctx.arc(b.x,b.y,4,0,Math.PI*2); 
    ctx.fillStyle='#ffdba1'; 
    ctx.fill();
  });

  
  enemies.forEach(e=>{
    ctx.beginPath(); 
    ctx.arc(e.x,e.y,e.r,0,Math.PI*2); 
    ctx.fillStyle='#ff6b6b'; 
    ctx.fill();
  });


  const ang = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  ctx.save(); 
  ctx.translate(player.x, player.y); 
  ctx.rotate(ang);
  ctx.beginPath(); 
  ctx.moveTo(16,0); 
  ctx.lineTo(-10,8); 
  ctx.lineTo(-10,-8); 
  ctx.closePath(); 
  ctx.fillStyle='#9ad1ff'; 
  ctx.fill();
  ctx.restore();
}

function loop(ts){
  if(!running) return endGame();
  if(paused){ requestAnimationFrame(loop); return }
  if(!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts-lastTs)/1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function startGame(){
  score = 0;
  bullets = [];
  enemies = [];
  player.x = W/2;
  player.y = H/2;
  player.health = 100;

  scoreEl.textContent='Score: 0';
  healthEl.textContent='Health: 100';

  running = true;
  paused=false;
  lastTs=0;

  requestAnimationFrame(loop);
}

function endGame(){
  setTimeout(()=>{
    alert('Game Over! Score: ' + score + '\nBest: ' + best);
  }, 100);
}

startBtn.addEventListener('click', ()=>{ if(!running) startGame(); });
pauseBtn.addEventListener('click', ()=>{ paused = !paused; pauseBtn.textContent = paused? 'Resume':'Pause' });
restartBtn.addEventListener('click', ()=>{ running=false; setTimeout(()=>startGame(),100) });

(function initSize(){
  canvas.style.width = W+'px'; 
  canvas.style.height = H+'px'; 
  resize();
})();
