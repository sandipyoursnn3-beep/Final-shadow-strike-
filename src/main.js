import Phaser from 'phaser';
import './style.css';

const $ = (id) => document.getElementById(id);
const menu = $('menu'), gameScreen = $('gameScreen');
let game, activeScene, mode = 'SURVIVAL', soundVolume = Number(localStorage.getItem('ss_volume') ?? .55);
let shakeEnabled = localStorage.getItem('ss_shake') !== '0';

class ArenaScene extends Phaser.Scene {
  constructor(){ super('Arena'); this.player={x:250,y:0,vx:0,vy:0,hp:100,ammo:12,reserve:48,coins:0,score:0,onGround:false,face:1}; this.enemies=[];this.bullets=[];this.enemyBullets=[];this.particles=[];this.platforms=[];this.elapsed=0;this.wave=1;this.kills=0;this.spawnTimer=0;this.reloadTimer=0;this.fireTimer=0;this.gameOver=false;this.paused=false;this.missionTarget=12;this.keys={};this.pointer={x:500,y:300,down:false};this.mobile={left:false,right:false,fire:false};this.jumpQueued=false; }
  create(){
    activeScene=this; this.w=2200;this.h=720;this.floor=590;this.cameras.main.setBounds(0,0,this.w,this.h);this.physics.world.setBounds(0,0,this.w,this.h);
    this.graphics=this.add.graphics();this.graphics.setDepth(2);
    this.player.y=this.floor-45;this.player.x=250;
    this.cameras.main.startFollow({x:this.player.x,y:this.player.y},true,.08,.08);
    this.cameras.main.setDeadzone(220,100);
    this.keys=this.input.keyboard.addKeys('A,D,W,SPACE,R,LEFT,RIGHT');
    this.input.on('pointermove',p=>{const pt=this.cameras.main.getWorldPoint(p.x,p.y);this.pointer.x=pt.x;this.pointer.y=pt.y;});
    this.input.on('pointerdown',p=>{if(p.button===0){this.pointer.down=true;const pt=this.cameras.main.getWorldPoint(p.x,p.y);this.pointer.x=pt.x;this.pointer.y=pt.y;}});
    this.input.on('pointerup',()=>this.pointer.down=false);
    this.platforms=[{x:540,y:470,w:210},{x:960,y:390,w:190},{x:1450,y:485,w:240},{x:1830,y:420,w:170}];
    this.spawnEnemy(900);this.spawnEnemy(1250);
    this.updateHud();this.sound.context.resume?.().catch(()=>{});
  }
  spawnEnemy(x){
    const typeRoll=Math.random(), type=typeRoll>.88?'heavy':typeRoll>.68?'runner':typeRoll>.48?'sniper':'rifle';
    const hp=type==='heavy'?100:type==='runner'?38:type==='sniper'?48:60;
    this.enemies.push({x:Phaser.Math.Clamp(x??(this.player.x+(Math.random()>.5?1:-1)*Phaser.Math.Between(550,850)),100,this.w-100),y:this.floor-42,vx:0,hp,maxHp:hp,type,fire:Phaser.Math.FloatBetween(.5,2),phase:Math.random()*6,alive:true});
  }
  update(time,delta){
    if(this.paused||this.gameOver)return;
    const dt=Math.min(delta/1000,.033);this.elapsed+=dt;this.spawnTimer+=dt;this.fireTimer=Math.max(0,this.fireTimer-dt);this.reloadTimer=Math.max(0,this.reloadTimer-dt);
    const p=this.player, left=this.keys.A.isDown||this.keys.LEFT.isDown||this.mobile.left, right=this.keys.D.isDown||this.keys.RIGHT.isDown||this.mobile.right;
    const move=(right?1:0)-(left?1:0);p.vx=Phaser.Math.Linear(p.vx,move*265,Math.min(1,dt*11));if(Math.abs(p.vx)<4)p.vx=0;if(move)p.face=move;
    if((Phaser.Input.Keyboard.JustDown(this.keys.W)||Phaser.Input.Keyboard.JustDown(this.keys.SPACE)||this.jumpQueued)&&p.onGround){p.vy=-540;p.onGround=false;this.sfx(260,.08,'triangle');}this.jumpQueued=false;
    p.vy+=1450*dt;p.x=Phaser.Math.Clamp(p.x+p.vx*dt,35,this.w-35);p.y+=p.vy*dt;p.onGround=false;
    if(p.y>=this.floor-44){p.y=this.floor-44;p.vy=0;p.onGround=true;}
    for(const plat of this.platforms){if(p.vy>=0&&p.x>plat.x-24&&p.x<plat.x+plat.w+24&&p.y+22>=plat.y&&p.y+22<=plat.y+22+p.vy*dt+8){p.y=plat.y-44;p.vy=0;p.onGround=true;}}
    if(Phaser.Input.Keyboard.JustDown(this.keys.R))this.reload();
    if(this.pointer.down||this.mobile.fire)this.shoot();
    for(const b of this.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;for(const e of this.enemies){if(e.alive&&Math.hypot(e.x-b.x,e.y-b.y)<23){e.hp-=b.damage;b.life=0;this.burst(b.x,b.y,'#c5ff62',5);if(e.hp<=0){e.alive=false;this.kills++;p.score+=100;p.coins+=8;this.sfx(120,.08,'square');}else this.sfx(90,.04,'triangle');break;}}}
    this.bullets=this.bullets.filter(b=>b.life>0&&b.x>0&&b.x<this.w);
    for(const e of this.enemies){if(!e.alive)continue;const dx=p.x-e.x,dist=Math.abs(dx);e.phase+=dt*7;const preferred=e.type==='sniper'?440:e.type==='heavy'?130:270;if(dist>preferred)e.x+=Math.sign(dx)*(e.type==='runner'?135:e.type==='heavy'?48:76)*dt;else if(dist<preferred*.65&&e.type==='sniper')e.x-=Math.sign(dx)*60*dt;
      e.y=this.floor-42+Math.sin(e.phase)*2;e.fire-=dt;if(e.fire<=0&&dist<760){e.fire=e.type==='sniper'?2.2:e.type==='heavy'?1.65:1.2;const ang=Math.atan2(p.y-10-e.y,p.x-e.x);this.enemyBullets.push({x:e.x,y:e.y-8,vx:Math.cos(ang)*390,vy:Math.sin(ang)*390,life:2});}
      if(dist<32&&Math.abs(p.y-e.y)<48){p.hp-=13*dt;}
    }
    for(const b of this.enemyBullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Math.hypot(b.x-p.x,b.y-(p.y-8))<22){b.life=0;p.hp-=17;this.burst(p.x,p.y,'#ff765f',7);if(shakeEnabled)this.cameras.main.shake(90,.003);}}
    this.enemyBullets=this.enemyBullets.filter(b=>b.life>0);
    if(this.spawnTimer>(mode==='SURVIVAL'?Math.max(.65,2.3-this.wave*.08):1.45)){this.spawnTimer=0;this.spawnEnemy();}
    if(mode==='SURVIVAL'&&this.kills>=this.wave*8){this.wave++;this.updateHud();this.showObjective('WAVE '+String(this.wave).padStart(2,'0')+' // HOSTILES INBOUND');}
    if(mode==='MISSION'&&this.kills>=this.missionTarget){this.finish(true);}
    if(p.hp<=0)this.finish(false);
    this.updateParticles(dt);this.updateHud();this.draw();
  }
  shoot(){
    const p=this.player;if(this.fireTimer>0||this.reloadTimer>0)return;
    if(p.ammo<=0){this.reload();return;}
    p.ammo--;this.fireTimer=.19;const ang=Math.atan2(this.pointer.y-(p.y-12),this.pointer.x-p.x),speed=880;
    this.bullets.push({x:p.x+Math.cos(ang)*26,y:p.y-12+Math.sin(ang)*26,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,life:1.2,damage:34});
    this.burst(p.x+Math.cos(ang)*34,p.y-12+Math.sin(ang)*34,'#c5ff62',3);this.sfx(115,.055,'sawtooth');this.updateHud();
  }
  reload(){const p=this.player;if(this.reloadTimer>0||p.ammo===12||p.reserve<=0)return;this.reloadTimer=1.05;this.time.delayedCall(1050,()=>{if(!this.scene.isActive())return;const n=Math.min(12-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n;this.updateHud();this.sfx(420,.09,'triangle');});this.showObjective('RELOADING // COVER');}
  burst(x,y,color,count){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=Phaser.Math.Between(35,180);this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:Phaser.Math.FloatBetween(.15,.45),max:.45,color});}}
  updateParticles(dt){for(const q of this.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=220*dt;q.life-=dt;}this.particles=this.particles.filter(q=>q.life>0);}
  draw(){
    const g=this.graphics,p=this.player;g.clear();const cam=this.cameras.main, left=cam.scrollX-20,right=left+cam.width+40;
    // atmospheric backdrop
    for(let i=0;i<8;i++){const x=i*330;g.fillStyle(i%2?0x122637:0x0d1c2a,.95);g.fillRect(x,180+(i%3)*30,180,410);}
    g.lineStyle(1,0x254355,.5);for(let x=Math.floor(left/80)*80;x<right;x+=80){g.lineBetween(x,0,x,this.h);}
    // distant skyline and lights
    for(let i=0;i<28;i++){const x=i*95;g.fillStyle(0x1a3445,.65);g.fillRect(x,300+(i%4)*24,55,290);g.fillStyle(0x42e8d5,.45);for(let j=0;j<3;j++)g.fillRect(x+12+j*13,325+(i%4)*24,4,8);}
    g.fillStyle(0x111e2a);g.fillRect(0,this.floor,this.w,this.h-this.floor);g.fillStyle(0x42e8d5,.9);g.fillRect(0,this.floor,this.w,3);g.lineStyle(1,0x294a5a,.8);for(let x=0;x<this.w;x+=60)g.lineBetween(x,this.floor+22,x+30,this.floor+22);
    for(const plat of this.platforms){g.fillStyle(0x263a4a);g.fillRect(plat.x,plat.y,plat.w,13);g.fillStyle(0x42e8d5);g.fillRect(plat.x,plat.y,plat.w,2);g.fillStyle(0x0a121d);g.fillRect(plat.x+8,plat.y+13,plat.w-16,13);}
    // player and weapon
    this.drawStick(g,p.x,p.y,p.face,0xc5ff62,true);
    for(const e of this.enemies)if(e.alive){this.drawStick(g,e.x,e.y,Math.sign(p.x-e.x)||-1,e.type==='heavy'?0xff9b52:0xff6478,false);g.fillStyle(0x263747);g.fillRect(e.x-20,e.y-56,40,4);g.fillStyle(0xff6478);g.fillRect(e.x-20,e.y-56,40*Math.max(0,e.hp/e.maxHp),4);}
    for(const b of this.bullets){g.fillStyle(0xc5ff62);g.fillCircle(b.x,b.y,4);g.lineStyle(2,0xc5ff62,.5);g.lineBetween(b.x,b.y,b.x-b.vx*.025,b.y-b.vy*.025);}
    for(const b of this.enemyBullets){g.fillStyle(0xff6478);g.fillCircle(b.x,b.y,4);g.lineStyle(2,0xff6478,.5);g.lineBetween(b.x,b.y,b.x-b.vx*.02,b.y-b.vy*.02);}
    for(const q of this.particles){g.fillStyle(Phaser.Display.Color.HexStringToColor(q.color).color,Math.max(0,q.life/q.max));g.fillCircle(q.x,q.y,2.5);}
    // aim reticle
    g.lineStyle(1.5,0xc5ff62,.8);g.strokeCircle(this.pointer.x,this.pointer.y,10);g.lineBetween(this.pointer.x-15,this.pointer.y,this.pointer.x-5,this.pointer.y);g.lineBetween(this.pointer.x+5,this.pointer.y,this.pointer.x+15,this.pointer.y);g.lineBetween(this.pointer.x,this.pointer.y-15,this.pointer.x,this.pointer.y-5);g.lineBetween(this.pointer.x,this.pointer.y+5,this.pointer.x,this.pointer.y+15);
  }
  drawStick(g,x,y,face,color,isPlayer){
    g.lineStyle(5,color,1);g.fillStyle(0x09131d,1);g.fillCircle(x,y-54,14);g.lineStyle(4,color,1);g.strokeCircle(x,y-54,14);
    g.lineBetween(x,y-39,x,y-10);g.lineBetween(x,y-31,x+face*17,y-17);g.lineBetween(x+face*17,y-17,x+face*31,y-24);
    g.lineBetween(x,y-30,x-face*15,y-17);g.lineBetween(x-face*15,y-17,x-face*25,y-10);
    g.lineBetween(x,y-10,x-12,y+15);g.lineBetween(x-12,y+15,x-18,y+30);g.lineBetween(x,y-10,x+12,y+15);g.lineBetween(x+12,y+15,x+18,y+30);
    g.lineStyle(4,isPlayer?0xc5ff62:0xe7edf2,1);g.lineBetween(x+face*8,y-27,x+face*42,y-34);g.lineStyle(5,0x9db6c4,1);g.lineBetween(x+face*28,y-34,x+face*53,y-34);g.fillStyle(0xffffff,1);g.fillCircle(x+face*54,y-34,2);
  }
  updateHud(){
    const p=this.player;$('healthValue').textContent=Math.max(0,Math.ceil(p.hp))+'%';$('healthFill').style.width=Math.max(0,p.hp)+'%';$('ammoValue').innerHTML=p.ammo+' <small>/ '+p.reserve+'</small>';$('creditsValue').textContent=String(p.coins).padStart(4,'0');$('waveText').textContent=mode==='SURVIVAL'?'WAVE '+String(this.wave).padStart(2,'0'):'MISSION 01';$('modeText').textContent=mode;$('objectiveText').textContent=mode==='SURVIVAL'?'ELIMINATE HOSTILES':'ELIMINATE '+Math.max(0,this.missionTarget-this.kills)+' HOSTILES';
  }
  showObjective(t){$('objectiveText').textContent=t;}
  sfx(freq,duration,type='square'){if(soundVolume<=0)return;try{const ctx=this.sound.context;const o=ctx.createOscillator(),gain=ctx.createGain();o.type=type;o.frequency.value=freq;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12*soundVolume,ctx.currentTime+.008);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(ctx.currentTime+duration);}catch(e){}}
  finish(win){this.gameOver=true;this.paused=true;$('resultKicker').textContent=win?'MISSION COMPLETE':'OPERATOR DOWN';$('resultHeading').innerHTML=win?'SECTOR<br><em>CLEARED</em>':'MISSION<br><em>FAILED</em>';$('resultMessage').textContent='ELIMINATIONS: '+this.kills+'  //  SCORE: '+this.player.score+'  //  CREDITS: '+this.player.coins;$('resultOverlay').classList.add('show');}
  setPaused(v){this.paused=v;}
}

function startGame(selectedMode){
  mode=selectedMode;menu.classList.remove('active');gameScreen.classList.add('active');$('pauseOverlay').classList.remove('show');$('resultOverlay').classList.remove('show');
  if(game){game.destroy(true);game=null;}
  game=new Phaser.Game({type:Phaser.CANVAS,parent:'gameMount',width:1280,height:720,backgroundColor:'#09121b',physics:{default:'arcade',arcade:{debug:false}},scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:true,pixelArt:false},scene:[ArenaScene]});
}
function backToMenu(){if(game){game.destroy(true);game=null;}gameScreen.classList.remove('active');menu.classList.add('active');$('pauseOverlay').classList.remove('show');$('resultOverlay').classList.remove('show');}
$('survivalBtn').onclick=()=>startGame('SURVIVAL');$('missionsBtn').onclick=()=>startGame('MISSION');
$('pauseBtn').onclick=()=>{if(!activeScene)return;activeScene.setPaused(true);$('pauseOverlay').classList.add('show');};
$('resumeBtn').onclick=()=>{$('pauseOverlay').classList.remove('show');activeScene?.setPaused(false);};
$('exitBtn').onclick=backToMenu;$('homeBtn').onclick=backToMenu;$('againBtn').onclick=()=>startGame(mode);
$('reloadBtn').onclick=()=>activeScene?.reload();
$('openSettings').onclick=()=>$('settingsOverlay').classList.add('show');$('closeSettings').onclick=()=>$('settingsOverlay').classList.remove('show');
$('volumeSlider').value=String(soundVolume);$('volumeSlider').oninput=e=>{soundVolume=Number(e.target.value);localStorage.setItem('ss_volume',String(soundVolume));};
$('shakeSelect').value=shakeEnabled?'1':'0';$('shakeSelect').onchange=e=>{shakeEnabled=e.target.value==='1';localStorage.setItem('ss_shake',shakeEnabled?'1':'0');};
document.querySelectorAll('[data-hold]').forEach(btn=>{const key=btn.dataset.hold;const down=e=>{e.preventDefault();if(activeScene)activeScene.mobile[key]=true;};const up=e=>{e.preventDefault();if(activeScene)activeScene.mobile[key]=false;};btn.addEventListener('pointerdown',down);['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,up));});
document.querySelector('[data-action="jump"]').onclick=()=>{if(activeScene)activeScene.jumpQueued=true;};
const fireBtn=document.querySelector('[data-action="fire"]');fireBtn.addEventListener('pointerdown',e=>{e.preventDefault();if(activeScene)activeScene.mobile.fire=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>fireBtn.addEventListener(ev,()=>{if(activeScene)activeScene.mobile.fire=false;}));
$('resultOverlay').addEventListener('pointerdown',e=>e.stopPropagation());
window.addEventListener('contextmenu',e=>e.preventDefault());
