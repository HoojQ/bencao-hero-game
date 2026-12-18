/* 本草勇者传：横版回合制 RPG */
const app = document.getElementById('app');
const SAVE_KEY = 'bencao-rpg-horizontal-v1';
const $ = s => app.querySelector(s);
const $$ = s => [...app.querySelectorAll(s)];
const rand = (a,b)=>a+Math.random()*(b-a);
const pick = arr=>arr[Math.floor(Math.random()*arr.length)];
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}

const DEFAULT_STATS = {
  attackCorrect:0, defenseCorrect:0, totalCorrect:0, wrong:0, streak:0, bestStreak:0,
  skills:0, potions:0, upgrades:0, permUpgrades:0, companions:0, ngClears:0, retries:0, endings:0, mobs:0, elites:0, phases:0,
  boss1:0,boss2:0,boss3:0,boss4:0,boss5:0
};
let save = loadSave();
save.stats = Object.assign({}, DEFAULT_STATS, save.stats||{});
save.achievements = save.achievements||{};
save.perm = Object.assign({}, ...PERM_UPGRADES.map(u=>({[u.id]:0})), save.perm||{});
save.companions = save.companions||{};
save.ng = Math.max(0, Math.round(save.ng||0));
save.essence = Math.max(0, Math.round(save.essence||0));
if(!save.storyCompanionHandled && save.hero && save.stats.boss1){
  const migrated=unlockStoryCompanion(true);
  if(migrated)save.storyCompanionId=migrated;
  save.storyCompanionHandled=true;
  persist();
}
let run = null;
let battle = null;
let story = null;
let modalCloseCallback = null;
let permReturn = null;
let lastMobReward = null;
let companionContinueCb = null;

function loadSave(){
  try{return Object.assign({hero:null,maxStage:0,completed:false,codex:{},muted:false,voice:true},JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'));}
  catch(e){return {hero:null,maxStage:0,completed:false,codex:{},muted:false,voice:true};}
}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}}

/* ---------- 成就 ---------- */
const achievementQueue=[];
let achievementShowing=false;
function achievementMetric(a){
  if(a.metric==='codex')return Object.keys(save.codex||{}).length;
  return save.stats?.[a.metric]||0;
}
function checkAchievements(){
  if(!save.stats||!ACHIEVEMENTS)return;
  let changed=false;
  for(const a of ACHIEVEMENTS){
    if(!save.achievements[a.id]&&achievementMetric(a)>=a.target){
      save.achievements[a.id]=Date.now();changed=true;achievementQueue.push(a);
    }
  }
  if(changed){persist();showNextAchievement();}
}
function showNextAchievement(){
  if(achievementShowing||!achievementQueue.length)return;
  achievementShowing=true;
  const a=achievementQueue.shift();
  let box=document.getElementById('achToastLayer');
  if(!box||!box.isConnected){box=document.createElement('div');box.id='achToastLayer';box.className='ach-toast-layer';app.appendChild(box);}
  const el=document.createElement('div');
  el.className='ach-toast pixel-border';
  el.innerHTML=`<div class="ach-icon">${a.icon}</div><div><small>成就解锁</small><b>${a.name}</b><span>${a.desc}</span></div>`;
  box.appendChild(el);
  AudioEngine.sfx('victory');
  setTimeout(()=>{el.classList.add('hide');setTimeout(()=>{el.remove();achievementShowing=false;showNextAchievement();},350);},3200);
}
function renderAchievements(){
  const count=Object.keys(save.achievements).length;
  const cards=ACHIEVEMENTS.map(a=>{
    const got=!!save.achievements[a.id];
    const cur=Math.min(achievementMetric(a),a.target);
    return `<div class="ach-card ${got?'got':'locked'}">
      <div class="ach-icon">${got?a.icon:'🔒'}</div>
      <b>${a.name}</b><small>${a.desc}</small>
      <div class="ach-progress"><i style="width:${cur/a.target*100}%"></i></div>
      <span>${got?'已解锁':`${cur}/${a.target}`}</span>
    </div>`;
  }).join('');
  openModal(`<h2>勇者成就 ${count}/${ACHIEVEMENTS.length}</h2>
    <div class="ach-grid">${cards}</div>
    <div class="center-actions" style="margin-top:14px"><button class="btn gold" data-action="close-modal">返回</button></div>`);
}

const HERBS = (window.HERB_IMAGES||[]).map(h=>Object.assign({},h,HERB_DETAILS[h.id]||{}));

/* ---------- 开源音乐/音效 + WebAudio 兜底 ---------- */
const MUSIC_FILES = {
  title:'assets/audio/story.mp3',
  story:'assets/audio/story.mp3',
  dialogue:'assets/audio/dialogue.mp3',
  mob:'assets/audio/mob.mp3',
  battle:'assets/audio/mob.mp3',
  elite:'assets/audio/elite.mp3',
  miniboss:'assets/audio/elite.mp3',
  boss:'assets/audio/boss.mp3',
  'boss-final':'assets/audio/boss-final.mp3'
};
const SFX_FILES = {
  hit:'assets/sfx/hit.mp3', crit:'assets/sfx/crit.mp3', skill:'assets/sfx/skill.mp3',
  heal:'assets/sfx/heal.mp3', shield:'assets/sfx/shield.mp3', phase:'assets/sfx/phase.mp3',
  victory:'assets/sfx/victory.mp3'
};
const Music = {
  audio:null, mode:'', fadeTimer:null,
  volumeFor(mode){return save.muted?0:({dialogue:.085,story:.115,title:.12,mob:.13,elite:.15,boss:.17,'boss-final':.19}[mode]||.12);},
  start(mode){
    if(!MUSIC_FILES[mode])mode='story';
    if(this.mode===mode&&this.audio){if(this.audio.paused)this.audio.play().catch(()=>{});return;}
    this.mode=mode;
    const old=this.audio;
    if(this.fadeTimer)clearInterval(this.fadeTimer);
    if(old){
      const from=old.volume;const to=0;const t0=performance.now();
      this.fadeTimer=setInterval(()=>{
        const p=Math.min(1,(performance.now()-t0)/420);
        old.volume=from+(to-from)*p;
        if(p>=1){clearInterval(this.fadeTimer);try{old.pause();old.currentTime=0;}catch(e){} if(old===this.audio)this.audio=null;}
      },30);
    }
    const a=new Audio(MUSIC_FILES[mode]);a.loop=true;a.preload='auto';a.volume=0;this.audio=a;
    a.play().then(()=>{
      if(this.audio!==a)return;
      const target=this.volumeFor(mode),t0=performance.now();
      const fi=setInterval(()=>{const p=Math.min(1,(performance.now()-t0)/650);a.volume=target*p;if(p>=1)clearInterval(fi);},30);
    }).catch(()=>{});
  },
  stop(){if(this.audio){try{this.audio.pause();this.audio.currentTime=0;}catch(e){}this.audio=null;}this.mode='';},
  applyMute(){if(this.audio)this.audio.volume=this.volumeFor(this.mode);}
};
const AudioEngine = {
  ctx:null, step:0, timer:null, mode:'title',
  ensure(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return;}
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    this.ctx=new AC(); this.master=this.ctx.createGain(); this.master.gain.value=save.muted?0:.12; this.master.connect(this.ctx.destination);
  },
  tone(freq,dur=.12,type='square',vol=.35,when=0){
    if(!this.ctx||save.muted)return;
    const t=this.ctx.currentTime+when,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);
  },
  fileSfx(name){
    const file=SFX_FILES[name];if(!file||save.muted)return false;
    try{const a=new Audio(file);a.volume=name==='crit'?.55:.42;a.play().catch(()=>{});return true;}catch(e){return false;}
  },
  sfx(name){
    this.ensure();
    if(this.fileSfx(name))return;
    if(name==='correct'){[523,659,784].forEach((f,i)=>this.tone(f,.12,'square',.32,i*.07));}
    if(name==='wrong'){this.tone(180,.22,'sawtooth',.25);this.tone(120,.25,'sawtooth',.18,.08);}
    if(name==='hit'){this.tone(90,.16,'sawtooth',.35);}
    if(name==='heal'){[392,523,659,784].forEach((f,i)=>this.tone(f,.16,'sine',.25,i*.08));}
    if(name==='skill'){[330,494,660,988].forEach((f,i)=>this.tone(f,.1,'square',.28,i*.055));}
    if(name==='victory'){[523,659,784,1046,784,1046].forEach((f,i)=>this.tone(f,.18,'square',.28,i*.12));}
    if(name==='defeat'){[330,262,208,156].forEach((f,i)=>this.tone(f,.28,'triangle',.28,i*.16));}
    if(name==='select'){this.tone(660,.07,'square',.18);}
  },
  startMusic(mode){Music.start(mode);},
  stopMusic(){Music.stop();}
};
document.addEventListener('pointerdown',()=>{try{AudioEngine.ensure();if(Music.mode&&(!Music.audio||Music.audio.paused))Music.start(Music.mode);}catch(e){}},{once:true});
const Voice = {
  audio:null,
  speak(text){
    if(!save.voice)return;
    this.stop();
    const plainText=text.replace(/^[^：:]{1,10}：/,'');
    const file=window.VOICE_MANIFEST?.[text]||window.VOICE_MANIFEST?.[plainText];
    if(file){
      try{
        this.audio=new Audio(file);
        this.audio.preload='auto';
        this.audio.play().catch(()=>this.systemSpeak(text));
        return;
      }catch(e){}
    }
    this.systemSpeak(text);
  },
  systemSpeak(text){
    if(!('speechSynthesis' in window))return;
    try{
      const u=new SpeechSynthesisUtterance(text.replace(/[「」]/g,''));
      u.lang='zh-CN';u.rate=1.04;u.pitch=1.05;
      const vs=speechSynthesis.getVoices().filter(v=>/zh|Chinese|Mandarin/i.test(v.lang+v.name));
      if(vs.length)u.voice=vs[0];
      speechSynthesis.speak(u);
    }catch(e){}
  },
  stop(){
    if(this.audio){try{this.audio.pause();this.audio.currentTime=0;}catch(e){}this.audio=null;}
    if('speechSynthesis' in window)speechSynthesis.cancel();
  }
};
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{};

/* ---------- 程序像素 SVG ---------- */
function heroSVG(type){
  const h=HEROES[type]||HEROES.sword,c=h.color;
  let extra='';
  if(type==='sword')extra=`
    <rect x="47" y="8" width="3" height="34" fill="#dcecff" stroke="#1b1420" stroke-width="1.5"/>
    <rect x="43" y="39" width="11" height="3" fill="#e1b64f" stroke="#1b1420" stroke-width="1.5"/>
    <rect x="47" y="42" width="3" height="7" fill="#5b3a22"/>`;
  if(type==='herb')extra=`
    <path d="M45 27 C55 17 58 25 49 32 C56 31 57 39 47 38 Z" fill="#69d66f" stroke="#1b1420" stroke-width="1.5"/>
    <rect x="43" y="34" width="3" height="14" fill="#3c7a35"/>`;
  if(type==='talisman')extra=`
    <rect x="45" y="24" width="10" height="15" fill="#ffe27a" stroke="#1b1420" stroke-width="1.5"/>
    <rect x="49" y="27" width="2" height="2" fill="#c43b2e"/><rect x="48" y="32" width="4" height="2" fill="#c43b2e"/>
    <path d="M22 14 L32 7 L42 14 Z" fill="#3b3150" stroke="#1b1420" stroke-width="1.5"/>`;
  if(type==='shield')extra=`
    <path d="M13 27 L23 24 L23 39 C23 46 18 50 13 52 C8 50 4 46 4 39 L4 24 Z" fill="#d8a64a" stroke="#1b1420" stroke-width="2"/>
    <path d="M13 29 L13 47" stroke="#7b4d22" stroke-width="2"/>`;
  const hair = type==='herb'
    ? `<path d="M23 15 Q32 5 41 15 L42 22 L22 22 Z" fill="#3a2418"/><circle cx="32" cy="10" r="4" fill="#3a2418"/>`
    : `<path d="M23 15 Q25 8 32 9 Q40 8 42 16 L42 20 L23 20 Z" fill="#2b1b14"/>`;
  return `<svg class="pixel-svg" viewBox="0 0 64 64" width="100%" height="100%" shape-rendering="crispEdges" aria-label="${h.name}">
    <ellipse cx="32" cy="58" rx="17" ry="4" fill="rgba(0,0,0,.32)"/>
    <rect x="25" y="45" width="6" height="10" fill="#292333" stroke="#171018" stroke-width="1.5"/>
    <rect x="34" y="45" width="6" height="10" fill="#292333" stroke="#171018" stroke-width="1.5"/>
    <rect x="23" y="53" width="9" height="4" fill="#171018"/><rect x="33" y="53" width="9" height="4" fill="#171018"/>
    <path d="M20 27 L44 27 L48 48 L16 48 Z" fill="${c}" stroke="#171018" stroke-width="2"/>
    <rect x="20" y="36" width="24" height="4" fill="#3a2418"/>
    <rect x="29" y="36" width="6" height="4" fill="#e1b64f"/>
    <rect x="15" y="29" width="6" height="15" fill="${c}" stroke="#171018" stroke-width="1.5"/>
    <rect x="43" y="29" width="6" height="15" fill="${c}" stroke="#171018" stroke-width="1.5"/>
    <rect x="16" y="42" width="5" height="5" fill="#f2c49b"/><rect x="44" y="42" width="5" height="5" fill="#f2c49b"/>
    <rect x="25" y="14" width="14" height="13" fill="#f2c49b" stroke="#171018" stroke-width="1.5"/>
    ${hair}
    <rect x="28" y="21" width="2.5" height="2.5" fill="#171018"/><rect x="35" y="21" width="2.5" height="2.5" fill="#171018"/>
    <rect x="30" y="25" width="5" height="1.5" fill="#9b5b45"/>
    ${extra}
  </svg>`;
}
function bossSVG(type){
  const common='shape-rendering="crispEdges" width="100%" height="100%"';
  if(type==='puppet')return `<svg viewBox="0 0 80 80" ${common}><ellipse cx="40" cy="72" rx="25" ry="5" fill="rgba(0,0,0,.35)"/>
    <rect x="24" y="34" width="32" height="34" fill="#8a5a32" stroke="#24170f" stroke-width="3"/><rect x="31" y="42" width="18" height="4" fill="#3d2718"/><rect x="31" y="52" width="18" height="4" fill="#3d2718"/>
    <rect x="27" y="14" width="26" height="22" fill="#a9743e" stroke="#24170f" stroke-width="3"/><rect x="32" y="22" width="5" height="5" fill="#b8ff7a"/><rect x="44" y="22" width="5" height="5" fill="#b8ff7a"/>
    <path d="M25 15 Q40 2 55 15 L50 20 Q40 13 30 20 Z" fill="#477a35" stroke="#24170f" stroke-width="2"/>
    <path d="M18 40 L8 31 M62 40 L72 31" stroke="#5b3a22" stroke-width="6"/></svg>`;
  if(type==='ice')return `<svg viewBox="0 0 80 80" ${common}><ellipse cx="40" cy="72" rx="24" ry="5" fill="rgba(0,0,0,.28)"/>
    <polygon points="40,8 61,31 56,66 24,66 19,31" fill="#9fe6ff" stroke="#17384d" stroke-width="3"/>
    <polygon points="40,8 40,66 24,66 19,31" fill="#62b9dd" opacity=".75"/>
    <polygon points="20,20 29,31 15,34" fill="#e8fbff" stroke="#17384d" stroke-width="2"/><polygon points="60,20 51,31 65,34" fill="#e8fbff" stroke="#17384d" stroke-width="2"/>
    <rect x="30" y="38" width="6" height="6" fill="#12324a"/><rect x="45" y="38" width="6" height="6" fill="#12324a"/><path d="M31 53 L49 53 L44 59 L36 59 Z" fill="#17384d"/></svg>`;
  if(type==='furnace')return `<svg viewBox="0 0 80 80" ${common}><ellipse cx="40" cy="72" rx="27" ry="5" fill="rgba(0,0,0,.38)"/>
    <path d="M18 35 H62 L57 69 H23 Z" fill="#6e3027" stroke="#210d0b" stroke-width="3"/><rect x="14" y="29" width="52" height="10" fill="#3a211d" stroke="#210d0b" stroke-width="3"/>
    <path d="M29 29 C20 17 34 13 31 4 C43 13 39 19 45 27 C49 18 57 20 53 10 C65 24 58 31 52 35 Z" fill="#ff8a32" stroke="#7a2418" stroke-width="2"/>
    <rect x="29" y="45" width="22" height="15" fill="#ffd15c" stroke="#210d0b" stroke-width="2"/><rect x="34" y="49" width="4" height="4" fill="#7a1e18"/><rect x="43" y="49" width="4" height="4" fill="#7a1e18"/></svg>`;
  if(type==='demon')return `<svg viewBox="0 0 80 80" ${common}><ellipse cx="40" cy="73" rx="27" ry="5" fill="rgba(0,0,0,.45)"/>
    <path d="M18 31 L8 10 L29 23 M62 31 L72 10 L51 23" fill="#d8b45a" stroke="#160b18" stroke-width="3"/>
    <path d="M20 28 Q40 12 60 28 L66 68 H14 Z" fill="#332044" stroke="#120914" stroke-width="3"/>
    <rect x="27" y="25" width="26" height="20" fill="#d8c1a0" stroke="#120914" stroke-width="3"/><rect x="31" y="33" width="6" height="5" fill="#ffcf4d"/><rect x="44" y="33" width="6" height="5" fill="#ffcf4d"/>
    <path d="M31 43 Q40 49 49 43" fill="none" stroke="#5b1d2b" stroke-width="3"/>
    <path d="M17 45 L4 58 L17 61 Z M63 45 L76 58 L63 61 Z" fill="#21142d" stroke="#120914" stroke-width="2"/>
    <rect x="31" y="53" width="18" height="10" fill="#c9a24a" opacity=".8"/></svg>`;
  return `<svg viewBox="0 0 80 80" ${common}><ellipse cx="40" cy="70" rx="25" ry="6" fill="rgba(0,0,0,.35)"/>
    <path d="M17 42 C10 24 27 13 40 18 C55 10 72 25 63 43 C70 59 55 69 40 65 C24 70 10 58 17 42 Z" fill="#7b3fa0" stroke="#24102e" stroke-width="3"/>
    <ellipse cx="31" cy="39" rx="6" ry="4" fill="#ffe45c"/><ellipse cx="50" cy="39" rx="6" ry="4" fill="#ffe45c"/>
    <circle cx="32" cy="39" r="2" fill="#160b18"/><circle cx="51" cy="39" r="2" fill="#160b18"/>
    <path d="M29 52 Q40 59 52 51" fill="none" stroke="#2a1030" stroke-width="4"/>
    <path d="M22 20 Q28 29 18 34 M58 20 Q52 29 63 34" stroke="#4f9d57" stroke-width="4" fill="none"/></svg>`;
}

/* ---------- CC0 像素精灵 ---------- */
const HERO_SPRITE = {
  sword:{sheet:'characters',row:14}, herb:{sheet:'characters',row:4},
  talisman:{sheet:'characters',row:16}, shield:{sheet:'characters',row:2}
};
const NAME_SPRITE = {
  '林砚':HERO_SPRITE.sword,'苏芷':HERO_SPRITE.herb,'陆玄':HERO_SPRITE.talisman,'石磐':HERO_SPRITE.shield,
  '蚀药瘴妖':{sheet:'monsters',row:6},'枯叶药傀':{sheet:'monsters',row:10},
  '寒髓冰魈':{sheet:'monsters',row:9},'丹炉炎魔':{sheet:'monsters',row:12},
  '蚀药之主':{sheet:'monsters',row:11}
};
function spriteHTML(sprite, cls=''){
  if(!sprite)return '';
  const prefix=sprite.sheet==='characters'?'c':'m';
  const crop=window.SPRITE_CROPS?.[`${prefix}${sprite.row}`];
  if(crop){
    const x2=crop.frames>1?100/(crop.frames-1):0;
    return `<div class="pixel-sprite cropped ${cls}" role="img" style="background-image:url('assets/sprites/crops/${crop.file}');background-size:${crop.frames*100}% 100%;aspect-ratio:${crop.w}/${crop.h};--x2:${x2}%"></div>`;
  }
  const meta=sprite.sheet==='characters'?{rows:18,cols:3}:{rows:56,cols:4};
  const y=sprite.row/(meta.rows-1)*100;
  const x2=100/(meta.cols-1);
  return `<div class="pixel-sprite ${cls}" style="background-image:url('assets/sprites/${sprite.sheet}.png');background-size:${meta.cols*100}% ${meta.rows*100}%;background-position:0 ${y}%;--x2:${x2}%"></div>`;
}
function heroArt(key,cls=''){return spriteHTML(HERO_SPRITE[key]||HERO_SPRITE.sword,cls);}
function enemyArt(enemy,cls=''){return spriteHTML(enemy?.sprite||{sheet:'monsters',row:7},cls);}
function storyPortrait(who){
  if(NAME_SPRITE[who])return spriteHTML(NAME_SPRITE[who],'story-pixel');
  if(who==='药王')return spriteHTML({sheet:'characters',row:17},'story-pixel');
  if(who==='勇者')return heroArt(save.hero,'story-pixel');
  return '';
}

/* ---------- 通用渲染 ---------- */
function show(id){$$('.screen').forEach(s=>s.classList.remove('active'));$('#'+id)?.classList.add('active');}
function openModal(html){
  let layer=$('#modalLayer');
  if(!layer){layer=document.createElement('div');layer.id='modalLayer';layer.className='modal-layer';app.appendChild(layer);}
  layer.innerHTML=`<div class="modal pixel-border">${html}</div>`;layer.style.display='flex';
}
function closeModal(){const l=$('#modalLayer');if(l){l.remove();}modalCloseCallback=null;}
function toastLog(msg){const el=$('#battleLog');if(el)el.textContent=msg;}

function renderTitle(){
  Voice.stop();AudioEngine.startMusic('title');
  const continueLabel=save.maxStage>=5?'重温最终战':(save.maxStage===0&&save.ng>0?`继续第 ${save.ng+1} 周目`:`继续第 ${save.maxStage+1} 章`);
  const showContinue=!!save.hero&&(save.maxStage>0||save.completed||save.ng>0);
  app.innerHTML=`
  <section class="screen active bg bg-title" id="titleScreen">
    <div class="bg-layer"></div>
    <button class="icon-btn" data-action="toggle-voice" title="配音开关">${save.voice?'🔊':'🔇'}</button>
    <div class="title-heroes">${Object.keys(HEROES).map(k=>`<div class="sprite float hero-sprite" style="width:clamp(58px,9vw,104px);height:clamp(58px,9vw,104px)">${heroArt(k)}</div>`).join('')}</div>
    <div class="title-wrap">
      <h1 class="game-logo">本草勇者传</h1>
      <div class="game-sub">药王的试炼 · 横版回合制RPG${save.ng>0?` · 第${save.ng+1}周目`:''}</div>
      <div class="title-actions">
        <button class="btn gold title-primary" data-action="new-game">${save.hero?'重新选择勇者':'开始试炼'}</button>
        ${showContinue?`<button class="btn blue title-primary" data-action="continue">${continueLabel}</button>`:''}
        ${save.completed&&save.maxStage>=5?`<button class="btn red title-primary" data-action="ng-plus">进入第 ${save.ng+2} 周目（BOSS强化）</button>`:''}
        <button class="btn ghost perm-title-btn" data-action="open-perm-title">🌳 修炼 · ${save.essence}</button>
        ${save.hero?`<button class="btn ghost companion-title-btn" data-action="companions">🤝 伙伴${unlockedCompanionIds().length?` ${unlockedCompanionIds().length}`:''}</button>`:'<span></span>'}
        <button class="btn ghost" data-action="achievements">成就 ${Object.keys(save.achievements||{}).length}/${ACHIEVEMENTS.length}</button>
        <button class="btn ghost" data-action="codex">图鉴 ${Object.keys(save.codex).length}/${HERBS.length}</button>
      </div>
    </div>
    <div class="title-foot">建议横屏游玩 · 小怪/精英/多阶段BOSS · 开源像素素材与音乐 · Piper剧情配音</div>
  </section>`;
}

function renderHeroSelect(){
  AudioEngine.sfx('select');
  app.innerHTML=`<section class="screen active bg bg-valley" id="selectScreen">
    <div class="select-wrap">
      <h2 class="screen-title">选择你的勇者之道</h2>
      <div class="hero-grid">
        ${Object.entries(HEROES).map(([k,h])=>`
          <button class="hero-card pixel-border ${save.hero===k?'selected':''}" data-action="pick-hero" data-hero="${k}">
            <div class="sprite hero-sprite">${heroArt(k)}</div>
            <h3>${h.name}</h3><div class="role">${h.role}</div>
            <p>${h.bg}</p>
            <div class="skill-mini"><b>${h.skill.name}</b><br>${h.skill.desc}</div>
          </button>`).join('')}
      </div>
      <div class="select-actions">
        <button class="btn ghost" data-action="title">返回</button>
        <button class="btn gold" data-action="confirm-hero" ${save.hero?'':'disabled'}>踏上旅途</button>
      </div>
    </div>
  </section>`;
}

/* ---------- 剧情 ---------- */
function playScenes(scenes,done){
  story={scenes,index:0,done,typing:false,timer:null};
  show('storyScreen');
  if(!$('#storyScreen')){
    app.insertAdjacentHTML('beforeend',`<section class="screen active" id="storyScreen"><div class="story-stage" id="storyStage"></div></section>`);
  }
  renderStoryScene();
}
function currentHeroName(){return HEROES[save.hero]?.name||'勇者';}
function renderStoryScene(){
  if(!story)return;
  const sc=story.scenes[story.index];if(!sc){finishStory();return;}
  if(sc.who==='勇者')sc=Object.assign({},sc,{who:currentHeroName()});
  Music.start(sc.who&&sc.who!=='旁白'?'dialogue':'story');
  Voice.speak(`${sc.who?sc.who+'：':''}${sc.text}`);
  const bg=sc.bg||CHAPTERS[run?.stage||0]?.bg||'valley';
  const isLeft=sc.side!=='right';
  const speaker=sc.who||'旁白';
  const portrait = storyPortrait(sc.who);
  $('#storyScreen').innerHTML=`
    <div class="bg bg-${bg}"></div>
    <div class="story-controls">
      <button class="btn small ghost" data-action="story-skip">跳过</button>
      <button class="btn small ghost" data-action="toggle-voice">${save.voice?'配音开':'配音关'}</button>
    </div>
    ${sc.place?`<div class="story-place">${sc.place}</div>`:''}
    ${portrait?`<div class="story-sprite ${isLeft?'left':'right'}">${portrait}</div>`:''}
    <div class="dialogue" data-action="story-next">
      ${speaker!=='旁白'?`<span class="speaker">${speaker}</span>`:''}
      <div class="text" id="typeText"></div>
      <span class="next">点击继续 ▸</span>
    </div>`;
  typeWriter(sc.text);
}
function typeWriter(text){
  const el=$('#typeText');if(!el)return;let i=0;story.typing=true;el.textContent='';
  clearInterval(story.timer);
  story.timer=setInterval(()=>{
    i++;el.textContent=text.slice(0,i);
    if(i>=text.length){clearInterval(story.timer);story.typing=false;}
  },24);
}
function nextStory(){
  if(!story)return;
  if(story.typing){clearInterval(story.timer);$('#typeText').textContent=story.scenes[story.index].text;story.typing=false;return;}
  story.index++;
  if(story.index>=story.scenes.length)finishStory();else renderStoryScene();
}
function finishStory(){
  Voice.stop();
  const current=story;
  const cb=current?.done;
  if(current?.timer)clearInterval(current.timer);
  story=null;
  cb&&cb();
}

/* ---------- 永久修炼 ---------- */
function permLevel(id){return clamp(Number(save.perm?.[id])||0,0,PERM_UPGRADES.find(u=>u.id===id)?.max||0);}
function permCost(u,level=permLevel(u.id)){return 45+level*30;}
function permBonus(){
  return {
    hp:permLevel('hp')*14,
    atk:permLevel('atk')*3,
    guard:permLevel('guard')*.02,
    crit:permLevel('crit')*.025,
    potion:permLevel('potion')*.06,
    energy:permLevel('energy')*8
  };
}
function addEssence(amount){
  const n=Math.max(0,Math.round(amount||0));
  save.essence+=n;
  return n;
}
function syncPermToRun(){
  if(!run)return;
  const next=permBonus(),old=run.perm||{hp:0,atk:0,guard:0,crit:0,potion:0,energy:0};
  const hpDelta=next.hp-(old.hp||0);
  run.maxHp+=hpDelta;
  run.hp=clamp(run.hp+hpDelta,1,run.maxHp);
  run.atk+=next.atk-(old.atk||0);
  run.crit+=next.crit-(old.crit||0);
  run.guardBonus+=next.guard-(old.guard||0);
  run.potionHeal=.45+next.potion;
  run.energy=clamp(run.energy+(next.energy-(old.energy||0)),0,100);
  run.perm=next;
}
function renderPerma(returnMode=null){
  permReturn=returnMode;
  const cards=PERM_UPGRADES.map(u=>{
    const lv=permLevel(u.id),maxed=lv>=u.max,cost=permCost(u,lv),enough=save.essence>=cost;
    const pips=Array.from({length:u.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('');
    return `<div class="perm-card ${maxed?'maxed':''}">
      <div class="perm-head"><span class="perm-icon">${u.icon}</span><div><b>${u.name}</b><small>${u.desc(lv)}</small></div></div>
      <div class="perm-pips">${pips}</div>
      <div class="perm-foot">
        <span>Lv.${lv}/${u.max}</span>
        ${maxed?'<button class="btn small" disabled>已满级</button>':`<button class="btn small gold" data-action="buy-perm" data-id="${u.id}" ${enough?'':'disabled'}>${cost} 药灵</button>`}
      </div>
    </div>`;
  }).join('');
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#7a4d18;font-weight:900">同一存档永久保留</div>
    <h2>药王修炼殿</h2>
    <div class="perm-balance">当前药灵 <b>${save.essence}</b><span>击败小怪、精英和 BOSS 可获得；重开章节也不会清空。</span></div>
    <div class="perm-grid">${cards}</div>
    <div class="center-actions" style="margin-top:12px">
      ${returnMode==='retry'
        ? '<button class="btn gold" data-action="perm-retry">修炼完成，重新挑战</button>'
        : '<button class="btn gold" data-action="close-modal">返回</button>'}
    </div>`);
}
function buyPerm(id){
  const u=PERM_UPGRADES.find(x=>x.id===id);if(!u)return;
  const lv=permLevel(id);
  if(lv>=u.max)return;
  const cost=permCost(u,lv);
  if(save.essence<cost)return;
  save.essence-=cost;save.perm[id]=lv+1;save.stats.permUpgrades++;
  AudioEngine.sfx('heal');checkAchievements();persist();syncPermToRun();renderPerma(permReturn);
}

/* ---------- 同行伙伴 ---------- */
function companionIds(){return save.hero?COMPANION_ORDER.filter(id=>id!==save.hero):[];}
function unlockedCompanionIds(){return companionIds().filter(id=>save.companions[id]);}
function companionCost(id){
  if(save.companions[id])return 0;
  const paidCount=companionIds().filter(x=>save.companions[x]&&x!==save.storyCompanionId).length;
  return 260+paidCount*160;
}
function unlockCompanion(id,source='buy',check=true){
  if(id===save.hero||save.companions[id])return false;
  save.companions[id]=true;save.stats.companions++;
  if(source==='story')save.storyCompanionId=id;
  if(check)checkAchievements();
  persist();return true;
}
function unlockStoryCompanion(silent=false){
  if(save.storyCompanionHandled)return null;
  const id=companionIds().find(x=>!save.companions[x]);
  if(id)unlockCompanion(id,'story',!silent);
  save.storyCompanionHandled=true;persist();return id;
}
function renderCompanions(mode='title'){
  const inBattle=mode==='battle'&&battle;
  const ids=companionIds();
  const cards=ids.map(id=>{
    const h=HEROES[id],a=COMPANION_ASSIST[id],got=!!save.companions[id];
    const cd=battle?.companionCd?.[id]||0;
    let action='';
    if(got){
      if(inBattle){
        const disabled=battle.phase!=='player'||battle.busy||cd>0;
        action=`<button class="btn small ${cd?'':'blue'}" data-action="companion-skill" data-id="${id}" ${disabled?'disabled':''}>${cd>0?`冷却 ${cd}`:'支援'}</button>`;
      }else{
        action='<span class="companion-joined">已同行</span>';
      }
    }else{
      const cost=companionCost(id);
      action=`<button class="btn small gold" data-action="companion-recruit" data-id="${id}" data-mode="${mode}" ${save.essence>=cost?'':'disabled'}>${cost} 药灵招募</button>`;
    }
    return `<div class="companion-card ${got?'got':''}">
      <div class="companion-head"><span class="companion-avatar">${h.name[0]}</span><div><b>${h.name}</b><small>${h.role}</small></div></div>
      <p>${a.desc}</p>
      ${!got?'<small class="companion-hint">第一章后可剧情入队，也可立即用药灵招募。</small>':''}
      <div class="companion-foot"><span>${got?'技能已解锁':`药灵 ${save.essence}`}</span>${action}</div>
    </div>`;
  }).join('');
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#7a4d18;font-weight:900">未选择的三位勇者会成为伙伴</div>
    <h2>同行伙伴</h2>
    ${ids.length?`<div class="companion-grid">${cards}</div>`:'<p style="text-align:center">先选择你的职业，其余三位勇者才会成为同行伙伴。</p>'}
    <div class="center-actions" style="margin-top:12px">
      ${inBattle?'<button class="btn gold" data-action="close-modal">返回战斗</button>':'<button class="btn gold" data-action="close-modal">返回</button>'}
    </div>`);
}
function recruitCompanion(id,mode){
  if(save.companions[id]||id===save.hero)return;
  const cost=companionCost(id);
  if(save.essence<cost)return;
  save.essence-=cost;unlockCompanion(id,'buy');AudioEngine.sfx('skill');
  renderCompanions(mode);
}
function useCompanionSkill(id){
  if(!battle||battle.phase!=='player'||battle.busy||!save.companions[id])return;
  if((battle.companionCd?.[id]||0)>0)return;
  battle.pendingCompanion=id;battle.pendingSkill=null;
  closeModal();AudioEngine.sfx('select');
  setLog(`${HEROES[id].name}准备支援：答对攻击药名即可发动「${COMPANION_ASSIST[id].name}」！`);
  $('#feedback').textContent=COMPANION_ASSIST[id].desc;
  updateHUD();
}

/* ---------- 多周目 ---------- */
function ngLevel(){return save.ng||0;}
function ngCombatMult(kind){
  const ng=ngLevel();
  if(kind==='boss')return {hp:1+ng*.45,atk:1+ng*.16};
  if(kind==='elite')return {hp:1+ng*.22,atk:1+ng*.08};
  return {hp:1+ng*.15,atk:1+ng*.06};
}
function ngEssenceMult(){return 1+ngLevel()*.25;}
function showNewGamePlus(){
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#9a4d22;font-weight:900">主线已完成</div>
    <h2>开启第 ${ngLevel()+2} 周目？</h2>
    <p style="text-align:center">药灵、永久修炼、图鉴、成就与已解锁伙伴都会继承；魔物与 BOSS 的生命、攻击和药灵奖励将随周目提高。</p>
    <div class="center-actions">
      <button class="btn gold" data-action="ng-plus">进入多周目</button>
      <button class="btn ghost" data-action="title">先回标题</button>
    </div>`);
}
function enterNewGamePlus(){
  save.ng=ngLevel()+1;save.stats.ngClears++;save.maxStage=0;save.completed=true;
  persist();checkAchievements();closeModal();
  run=newRun();startStage(0);
}

/* ---------- 战斗 ---------- */
function newRun(){
  const p=permBonus();
  run={stage:save.maxStage||0,maxHp:100+p.hp,hp:100+p.hp,atk:18+p.atk,potions:3,energy:30+p.energy,spirit:0,
    power:0,crit:.10+p.crit,energyGain:1,guardBonus:p.guard,potionHeal:.45+p.potion,empowered:false,upgrades:[],perm:p};
  return run;
}
function startStage(i){
  if(i>=CHAPTERS.length){playEnding();return;}
  run.stage=i;save.maxStage=i;persist();
  const ch=CHAPTERS[i];
  playScenes(ch.intro.map(s=>Object.assign({bg:ch.bg},s)),()=>{
    playScenes(ch.before.map(s=>Object.assign({bg:ch.bg},s)),()=>startEncounter(i,'mob',0));
  });
}
function makeEnemy(i,kind='boss',seq=0){
  const scaleHp=1+i*.08, scaleAtk=1+i*.04;
  const ng=ngCombatMult(kind);
  if(kind==='mob'||kind==='elite'){
    const e=ENCOUNTERS[i][seq]||ENCOUNTERS[i][0];
    const elite=kind==='elite';
    return {
      kind, seq, name:e.name, type:e.type, sprite:e.sprite, attackLine:elite?'精英怪释放出猛烈的瘴气攻击！':'魔物扑来，药气浑浊！',
      hp:Math.round(e.hp*scaleHp*(elite?1.08:1)*ng.hp), atk:Math.round(e.atk*scaleAtk*ng.atk),
      reward:{spirit:Math.round(e.spirit*ngEssenceMult()),potionChance:e.potionChance,potion:elite?1:0,atkBonus:e.atkBonus||0}
    };
  }
  const b=BOSSES[i];
  return {
    kind:'boss', seq:-1, boss:b, name:b.name, type:b.type, sprite:b.sprite, attackLine:b.attackLine,
    hp:Math.round(b.hp*scaleHp*ng.hp), atk:Math.round(b.atk*scaleAtk*ng.atk), phases:b.phases||[], revive:b.revive||null,
    reward:{spirit:Math.round((200+i*50)*ngEssenceMult()),potion:1}
  };
}
function startEncounter(i,kind='mob',seq=0){
  if(i>=CHAPTERS.length){playEnding();return;}
  const enemy=makeEnemy(i,kind,seq);
  battle={index:i,kind,seq,boss:kind==='boss'?BOSSES[i]:null,enemy,
    enemyMax:enemy.hp,enemyHp:enemy.hp,baseAtk:enemy.atk,enemyAtk:enemy.atk,
    phaseIndex:0,revived:false,phaseBannerUntil:0,
    phase:'player',question:null,busy:false,shield:0,guardTurns:0,vulnTurns:0,pendingSkill:null,pendingCompanion:null,
    companionCd:{},
    log:kind==='boss'?'BOSS战：辨出药名，发动攻击！':kind==='elite'?'精英战：稳住辨药节奏！':'遭遇魔物！辨出药名发动攻击！'};
  AudioEngine.startMusic(kind==='boss'?'boss':kind==='elite'?'elite':'mob');
  renderBattleShell();
  showEncounterBanner(kind==='boss'?'⚠ BOSS 战':kind==='elite'?'◆ 精英魔物':'普通魔物',enemy.name);
  nextPlayerQuestion();
}
function startBattle(i){startEncounter(i,'boss',-1);}
function showEncounterBanner(kicker,name){
  const stage=$('#battleStage');if(!stage)return;
  const el=document.createElement('div');el.className=`encounter-banner ${battle.kind}`;
  el.innerHTML=`<small>${kicker}</small><b>${name}</b>`;
  stage.appendChild(el);setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),500);},1150);
}
function renderBattleShell(){
  const h=HEROES[save.hero];
  show('battleScreen');
  $('#battleScreen')?.remove();
  app.insertAdjacentHTML('beforeend',`<section class="screen active" id="battleScreen">
    <div class="battle-wrap">
      <div class="hud">
        <div class="hud-card">
          <div class="hud-name"><b>${h.name}</b><span id="hpText"></span></div>
          <div class="hpbar"><i id="hpBar"></i></div>
          <div class="energybar"><i id="energyBar"></i></div>
          <div class="shieldbar"><i id="shieldBar"></i></div>
        </div>
        <div class="stage-label" id="stageLabel"></div>
        <div class="hud-card right enemy-hud ${battle.kind}">
          <div class="hud-name"><b id="enemyName"></b><span id="enemyHpText"></span></div>
          <div class="hpbar"><i id="enemyHpBar"></i></div>
          <div class="phase-pips" id="phasePips"></div>
        </div>
      </div>
      <div class="battle-stage" id="battleStage">
        <div class="bg bg-${CHAPTERS[battle.index].bg}"></div>
        <div class="buff-row" id="buffRow"></div>
        <div class="intent" id="intentText"></div>
        <div class="fighter hero hero-sprite" id="heroFighter">${heroArt(save.hero)}</div>
        <div class="enemy-aura ${battle.kind} type-${battle.enemy.type}" id="enemyAura"></div>
        <div class="fighter enemy enemy-sprite ${battle.kind} type-${battle.enemy.type}" id="enemyFighter">${enemyArt(battle.enemy)}</div>
        <div class="fx-layer" id="fxLayer"></div>
        <div class="phase-banner" id="phaseBanner"></div>
        <div class="battle-log" id="battleLog"></div>
      </div>
      <div class="quiz-panel">
        <div class="quiz-visual">
          <img class="herb-img" id="herbImg" alt="药材图片" data-action="zoom-herb">
          <div class="quiz-tag" id="quizTag">药名</div>
          <div class="zoom-hint">点图放大</div>
        </div>
        <div class="quiz-main">
          <div class="quiz-prompt"><span id="quizPrompt"></span><span class="phase" id="phaseText"></span></div>
          <div class="options" id="options"></div>
          <div class="command-row" id="commandRow"></div>
          <div class="quiz-feedback" id="feedback"></div>
        </div>
      </div>
    </div>
  </section>`);
  updateHUD();
}
function updateHUD(){
  if(!battle||!run)return;
  $('#hpText').textContent=`生命 ${Math.max(0,Math.round(run.hp))}/${run.maxHp}`;
  $('#hpBar').style.width=`${clamp(run.hp/run.maxHp*100,0,100)}%`;
  $('#energyBar').style.width=`${clamp(run.energy,0,100)}%`;
  $('#shieldBar').style.width=`${clamp(battle.shield/80*100,0,100)}%`;
  const kindLabel=battle.kind==='boss'?'BOSS':battle.kind==='elite'?'精英':'小怪';
  $('#enemyName').innerHTML=`<span class="enemy-kind-tag ${battle.kind}">${kindLabel}</span>${battle.enemy.name}`;
  $('#enemyHpText').textContent=`${Math.max(0,Math.round(battle.enemyHp))}/${battle.enemyMax}`;
  $('#enemyHpBar').style.width=`${clamp(battle.enemyHp/battle.enemyMax*100,0,100)}%`;
  const place=CHAPTERS[battle.index]?.title||'';
  $('#stageLabel').innerHTML=`${place}<br>第${ngLevel()+1}周目 · 威胁 ${'★'.repeat(battle.index+1)}<br>药灵 ${save.essence}`;
  const pips=$('#phasePips');
  if(pips){
    const total=(battle.enemy.phases?.length||0)+(battle.enemy.revive?1:0);
    const done=battle.phaseIndex+(battle.revived?1:0);
    pips.innerHTML=total?Array.from({length:total},(_,i)=>`<i class="${i<done?'on':''}"></i>`).join(''):'';
  }
  $('#intentText').textContent=battle.phase==='enemy'?`敌方回合：${battle.enemy.attackLine}`:'你的回合：认药成功即可攻击';
  const buffs=[];
  if(battle.shield>0)buffs.push(`药盾 ${Math.round(battle.shield)}`);
  if(battle.guardTurns>0)buffs.push(`减伤 ${battle.guardTurns}回合`);
  if(battle.vulnTurns>0)buffs.push(`易伤 ${battle.vulnTurns}回合`);
  if(run.empowered)buffs.push('药心强化');
  $('#buffRow').innerHTML=buffs.map(x=>`<span class="buff">${x}</span>`).join('');
  const skill=HEROES[save.hero].skill;
  const companionCount=unlockedCompanionIds().length;
  $('#commandRow').innerHTML=`
    <button class="btn small skill-btn ${run.energy>=skill.cost?'ready':''}" data-action="skill" ${run.energy>=skill.cost?'':'disabled'}>${skill.name} ${skill.cost}</button>
    <button class="btn small companion-btn" data-action="companion-panel">伙伴${companionCount?` ${companionCount}`:''}</button>
    <button class="btn small ghost" data-action="potion" ${run.potions>0?'':'disabled'}>汤药×${run.potions}</button>
    <button class="btn small red" data-action="retreat">撤退</button>`;
}
function makeQuestion(phase){
  const target=pick(HERBS);
  unlock(target.id);
  const others=shuffle(HERBS.filter(h=>h.id!==target.id)).slice(0,3);
  return {
    phase,
    herbId:target.id,
    image:target.image,
    prompt:phase==='attack'?'攻击认药：这味药叫什么？':'防御认药：这味药叫什么？',
    tag:'药名',
    options:shuffle([target,...others]).map(h=>({text:h.name,correct:h.id===target.id}))
  };
}
function renderQuestion(q){
  battle.question=q;battle.busy=false;
  $('#herbImg').src=q.image;$('#quizPrompt').textContent=q.prompt;$('#quizTag').textContent=q.tag;
  $('#phaseText').textContent=q.phase==='attack'?'玩家攻击回合':'BOSS攻击 · 防御回合';
  $('#feedback').textContent='';
  $('#options').innerHTML=q.options.map((o,i)=>`<button class="opt" data-action="answer" data-i="${i}">${o.text}</button>`).join('');
  updateHUD();
}
function nextPlayerQuestion(){
  if(!battle)return;
  battle.phase='player';battle.pendingSkill=null;battle.pendingCompanion=null;
  Object.keys(battle.companionCd||{}).forEach(id=>{if(battle.companionCd[id]>0)battle.companionCd[id]--;});
  setLog('你的回合：认对药名即可攻击！');
  renderQuestion(makeQuestion('attack'));
}
function nextEnemyQuestion(){
  if(!battle)return;
  battle.phase='enemy';
  setLog('对方回合：认对药名即可防御！');
  renderQuestion(makeQuestion('defense'));
}
function setLog(t){battle.log=t;const el=$('#battleLog');if(el)el.textContent=t;}
function floatText(selector,text,kind=''){
  const stage=$('#battleStage'),f=$(selector);if(!stage||!f)return;
  const r=f.getBoundingClientRect(),sr=stage.getBoundingClientRect();
  const el=document.createElement('div');el.className=`float-dmg ${kind}`;el.textContent=text;
  el.style.left=`${r.left-sr.left+r.width*.5+rand(-12,12)}px`;el.style.top=`${r.top-sr.top+10}px`;
  stage.appendChild(el);setTimeout(()=>el.remove(),1000);
}
function animate(selector,cls){const el=$(selector);if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);}
function fxAt(selector,type){
  const stage=$('#battleStage'),target=$(selector);if(!stage||!target)return;
  const layer=$('#fxLayer')||stage;
  const sr=stage.getBoundingClientRect(),r=target.getBoundingClientRect();
  const x=r.left-sr.left+r.width/2,y=r.top-sr.top+r.height*.42;
  const el=document.createElement('div');el.className=`battle-fx fx-${type}`;el.style.left=`${x}px`;el.style.top=`${y}px`;
  if(type==='crit'||type==='skill'){
    for(let i=0;i<14;i++){const p=document.createElement('i');const a=Math.random()*Math.PI*2,d=34+Math.random()*58;
      p.style.setProperty('--dx',`${Math.cos(a)*d}px`);p.style.setProperty('--dy',`${Math.sin(a)*d}px`);el.appendChild(p);}
  }
  layer.appendChild(el);setTimeout(()=>el.remove(),950);
  if(type==='crit'){stage.classList.remove('screen-crit');void stage.offsetWidth;stage.classList.add('screen-crit');setTimeout(()=>stage.classList.remove('screen-crit'),520);}
}
function showPhaseBanner(title,line,final=false){
  const el=$('#phaseBanner');if(!el)return;
  el.className=`phase-banner show ${final?'final':''}`;
  el.innerHTML=`<small>${final?'FINAL PHASE':'BOSS PHASE'}</small><b>${title}</b><span>${line||''}</span>`;
  setTimeout(()=>{el.classList.remove('show');},1900);
}
function triggerBossPhases(){
  if(!battle||battle.kind!=='boss'||!battle.enemy.phases)return false;
  const ratio=battle.enemyHp/battle.enemyMax;
  const ph=battle.enemy.phases[battle.phaseIndex];
  if(ph&&ratio<=ph.at){
    battle.phaseIndex++;
    battle.enemyAtk=Math.round(battle.baseAtk*(ph.atkMult||1));
    battle.enemy.attackLine=ph.line||battle.enemy.attackLine;
    save.stats.phases++;checkAchievements();
    AudioEngine.sfx('phase');Music.start(battle.phaseIndex>=battle.enemy.phases.length?'boss-final':'boss');
    showPhaseBanner(ph.name,ph.line,battle.phaseIndex>=battle.enemy.phases.length);
    fxAt('#enemyFighter','phase');animate('#enemyFighter','phase-boost');
    setLog(`BOSS进入「${ph.name}」！攻击提升。`);updateHUD();
    return true;
  }
  return false;
}
function reviveBossIfNeeded(){
  if(!battle||battle.kind!=='boss'||battle.revived||!battle.enemy.revive||battle.enemyHp>0)return false;
  const rv=battle.enemy.revive;battle.revived=true;
  battle.enemyMax=Math.round(battle.enemyMax*rv.hp);battle.enemyHp=battle.enemyMax;
  battle.baseAtk=Math.round(battle.baseAtk*(rv.atkMult||1));battle.enemyAtk=battle.baseAtk;
  battle.enemy.name=rv.name;battle.enemy.type=rv.type;battle.enemy.sprite=rv.sprite;battle.enemy.attackLine=rv.line;
  AudioEngine.sfx('phase');Music.start('boss-final');
  renderBattleShell();showPhaseBanner('第二生命',rv.line,true);fxAt('#enemyFighter','phase');
  setLog(rv.line);updateHUD();return true;
}
function recordAnswer(correct,phase){
  const st=save.stats;
  if(correct){
    st.totalCorrect++;st.streak++;st.bestStreak=Math.max(st.bestStreak,st.streak);
    if(phase==='attack')st.attackCorrect++;else st.defenseCorrect++;
  }else{
    st.wrong++;st.streak=0;
  }
  checkAchievements();
}
function answer(i){
  if(!battle||battle.busy)return;
  const q=battle.question;if(!q)return;battle.busy=true;
  const correct=q.options[i].correct;
  $$('#options .opt').forEach((btn,idx)=>{btn.disabled=true;if(q.options[idx].correct)btn.classList.add('correct');else if(idx===i)btn.classList.add('wrong');});
  if(correct)AudioEngine.sfx('correct');else AudioEngine.sfx('wrong');
  recordAnswer(correct,q.phase);
  if(q.phase==='attack'){
    if(correct){
      run.energy=clamp(run.energy+26*run.energyGain,0,100);
      let dmg=Math.round(run.atk*(1+run.power*.2));
      let label='',effect='slash',isCrit=false;
      const skill=battle.pendingSkill;
      const companionId=battle.pendingCompanion;
      if(companionId){
        const cfg=COMPANION_ASSIST[companionId];
        AudioEngine.sfx('skill');
        label=cfg.name;effect=cfg.fx;
        battle.companionCd[companionId]=cfg.cd;
        if(cfg.mult){
          dmg=Math.round(dmg*cfg.mult);
          if(cfg.vuln)battle.vulnTurns=Math.max(battle.vulnTurns,cfg.vuln);
          floatText('#enemyFighter',`${HEROES[companionId].name} ${dmg}`,'crit');
        }else if(cfg.heal){
          dmg=0;const heal=Math.round(run.maxHp*cfg.heal);run.hp=clamp(run.hp+heal,0,run.maxHp);battle.shield+=cfg.shield;
          floatText('#heroFighter',`+${heal}`,'heal');fxAt('#heroFighter','heal');AudioEngine.sfx('heal');
        }else if(cfg.shield){
          dmg=0;battle.shield+=cfg.shield;if(cfg.guard)battle.guardTurns=Math.max(battle.guardTurns,cfg.guard);
          floatText('#heroFighter',`药盾+${cfg.shield}`,'block');fxAt('#heroFighter','shield');
        }
        battle.pendingCompanion=null;
      }else if(skill){
        AudioEngine.sfx('skill');
        if(save.hero==='sword'){dmg=Math.round(dmg*2.3);run.empowered=true;label=HEROES.sword.skill.name;effect='skill-sword';}
        if(save.hero==='talisman'){dmg=Math.round(dmg*1.8);battle.vulnTurns=2;label=HEROES.talisman.skill.name;effect='skill-thunder';}
        if(save.hero==='herb'){
          dmg=0;const heal=Math.round(run.maxHp*.22+18);run.hp=clamp(run.hp+heal,0,run.maxHp);battle.shield+=18;
          floatText('#heroFighter',`+${heal}`,'heal');AudioEngine.sfx('heal');fxAt('#heroFighter','heal');label=HEROES.herb.skill.name;
        }
        if(save.hero==='shield'){
          dmg=0;battle.shield+=34;battle.guardTurns=2;floatText('#heroFighter','药盾+34','block');fxAt('#heroFighter','shield');label=HEROES.shield.skill.name;
        }
        run.energy=Math.max(0,run.energy-HEROES[save.hero].skill.cost);
        save.stats.skills++;checkAchievements();
      }else{
        isCrit=Math.random()<clamp(run.crit,0,.95);
        if(run.empowered){isCrit=true;run.empowered=false;}
        if(isCrit){dmg=Math.round(dmg*1.75);floatText('#enemyFighter',`暴击 ${dmg}`,'crit');}else floatText('#enemyFighter','-'+dmg);
      }
      if(battle.vulnTurns>0 && dmg>0)dmg=Math.round(dmg*1.25);
      if(dmg>0){
        battle.enemyHp=Math.max(0,battle.enemyHp-dmg);
        animate('#enemyFighter','hit');animate('#heroFighter','attack-right');
        fxAt('#enemyFighter',isCrit?'crit':effect);
        AudioEngine.sfx(isCrit?'crit':(skill||companionId)?'skill':'hit');
      }
      if(label)setLog(dmg>0?`${label}命中！造成 ${dmg} 点伤害。`:`${label}生效！`);
      else setLog(`认药正确！攻击造成 ${dmg} 点伤害。`);
      if(battle.vulnTurns>0)battle.vulnTurns--;
      updateHUD();
      if(battle.enemyHp<=0){
        if(reviveBossIfNeeded()){setTimeout(nextEnemyQuestion,1250);return;}
        setTimeout(victory,850);return;
      }
      triggerBossPhases();
      setTimeout(nextEnemyQuestion,1050);
    }else{
      setLog('认药失败，本次攻击落空！');floatText('#heroFighter','未命中');
      setTimeout(nextEnemyQuestion,950);
    }
  }else{
    let raw=battle.enemyAtk;
    if(correct){
      let reduce=.62+run.guardBonus;
      if(battle.guardTurns>0)reduce+=.25;
      reduce=clamp(reduce,0,.94);
      let dmg=Math.max(1,Math.round(raw*(1-reduce)));
      let absorbed=Math.min(battle.shield,dmg);battle.shield-=absorbed;dmg-=absorbed;
      run.hp=clamp(run.hp-dmg,0,run.maxHp);
      animate('#heroFighter','hit');AudioEngine.sfx(absorbed>0?'shield':'hit');
      fxAt('#heroFighter',absorbed>0?'shield':'block');
      floatText('#heroFighter',absorbed>0?`盾挡${absorbed} -${dmg}`:`-${dmg}`,'block');
      setLog(`防御成功！伤害大幅降低${absorbed?`，药盾抵挡 ${absorbed}`:''}。`);
      run.energy=clamp(run.energy+20*run.energyGain,0,100);
      if(battle.guardTurns>0)battle.guardTurns--;
    }else{
      let absorbed=Math.min(battle.shield,raw);battle.shield-=absorbed;raw-=absorbed;
      run.hp=clamp(run.hp-raw,0,run.maxHp);
      animate('#heroFighter','hit');AudioEngine.sfx('crit');fxAt('#heroFighter','crit');floatText('#heroFighter',`-${raw}`);
      setLog(`防御失败！受到 ${raw} 点伤害。`);
    }
    updateHUD();
    if(run.hp<=0){setTimeout(defeat,850);return;}
    setTimeout(nextPlayerQuestion,1050);
  }
}
function useSkill(){
  if(!battle||battle.phase!=='player'||battle.busy)return;
  const cost=HEROES[save.hero].skill.cost;
  if(run.energy<cost)return;
  battle.pendingSkill=save.hero;AudioEngine.sfx('select');
  setLog(`即将释放「${HEROES[save.hero].skill.name}」，请答对攻击认药！`);
  $('#feedback').textContent=HEROES[save.hero].skill.desc;
}
function usePotion(){
  if(!battle||battle.phase!=='player'||battle.busy||run.potions<=0)return;
  run.potions--;const heal=Math.round(run.maxHp*(run.potionHeal||.45));run.hp=clamp(run.hp+heal,0,run.maxHp);
  save.stats.potions++;checkAchievements();
  AudioEngine.sfx('heal');floatText('#heroFighter',`+${heal}`,'heal');fxAt('#heroFighter','heal');setLog('喝下汤药，恢复生命。敌方回合开始！');updateHUD();
  battle.busy=true;setTimeout(nextEnemyQuestion,850);
}
function grantEncounterReward(enemy){
  const r=enemy.reward||{};
  const got={spirit:r.spirit||0,potions:r.potion||0,atk:r.atkBonus||0,randomPotion:false};
  run.spirit+=got.spirit;
  got.essence=addEssence(got.spirit);
  if(r.potionChance&&Math.random()<r.potionChance){got.potions++;got.randomPotion=true;}
  run.potions+=got.potions;
  if(got.atk)run.atk+=got.atk;
  persist();
  return got;
}
function showMobReward(got){
  lastMobReward=got;
  const elite=battle.kind==='elite';
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:${elite?'#8b3fb0':'#347a42'};font-weight:900">${elite?'精英魔物已净化':'魔物已净化'}</div>
    <h2>${elite?'精英奖励':'战斗奖励'}</h2>
    <div class="reward-grid">
      <div><b>药灵收入</b><span>+${got.essence}</span></div>
      <div><b>救命汤药</b><span>+${got.potions}</span></div>
      ${got.atk?`<div><b>攻击成长</b><span>+${got.atk}</span></div>`:''}
      <div><b>药灵余额</b><span>${save.essence}</span></div>
    </div>
    <p style="text-align:center">${elite?'精英掉落已收入药囊，前方就是本章BOSS。':'短暂休整后继续深入，精英魔物与BOSS就在前方。'}</p>
    <div class="center-actions">
      <button class="btn ghost" data-action="open-perm-reward">药灵修炼</button>
      <button class="btn gold" data-action="next-encounter">继续前进</button>
    </div>`);
}
function advanceAfterReward(){
  if(!battle)return;
  const i=battle.index,kind=battle.kind;
  lastMobReward=null;permReturn=null;
  closeModal();battle=null;
  if(kind==='mob')startEncounter(i,'elite',1);
  else startEncounter(i,'boss',-1);
}
function victory(){
  if(!battle)return;
  AudioEngine.sfx('victory');Music.stop();
  animate('#enemyFighter','dead');
  const i=battle.index,kind=battle.kind;
  if(kind==='mob')save.stats.mobs++;
  if(kind==='elite')save.stats.elites++;
  checkAchievements();persist();
  if(kind!=='boss'){
    const got=grantEncounterReward(battle.enemy);
    setTimeout(()=>showMobReward(got),750);
    return;
  }
  save.maxStage=Math.max(save.maxStage,i+1);if(i===4)save.completed=true;
  const bossEssence=addEssence(battle.enemy.reward.spirit);
  save.stats[`boss${i+1}`]=1;checkAchievements();persist();
  setTimeout(()=>{
    playScenes(CHAPTERS[i].after.map(s=>Object.assign({bg:CHAPTERS[i].bg},s)),()=>{
      if(i===0)showCompanionUnlockThen(()=>showUpgrade(bossEssence));
      else if(i<4)showUpgrade(bossEssence);
      else playEnding();
    });
  },900);
}
function defeat(){
  if(!battle)return;
  AudioEngine.sfx('defeat');Music.stop();animate('#heroFighter','dead');
  setTimeout(()=>{
    openModal(`<h2>勇者倒下了</h2><p>辨错的药名让瘴气有机可乘，但药王的试炼不会因此结束。重新稳住呼吸，再辨一次。</p>
      <div class="center-actions">
        <button class="btn gold" data-action="retry">重新挑战</button>
        <button class="btn blue" data-action="open-perm-defeat">药灵修炼</button>
        <button class="btn ghost" data-action="title">返回标题</button>
      </div>`);
  },900);
}
function retryBattle(){
  if(!battle)return;
  const {index,kind,seq}=battle;
  permReturn=null;closeModal();syncPermToRun();run.hp=run.maxHp;run.energy=clamp(Math.max(run.energy,35+(permBonus().energy||0)),0,100);
  save.stats.retries++;checkAchievements();persist();startEncounter(index,kind,seq);
}
function showCompanionUnlockThen(cb){
  const id=unlockStoryCompanion();
  if(!id){cb&&cb();return;}
  const h=HEROES[id];
  companionContinueCb=cb||null;
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#347a42;font-weight:900">新伙伴加入</div>
    <h2>${h.name} · ${h.role}</h2>
    <p style="text-align:center">${h.bg}</p>
    <div class="companion-unlock-skill"><b>${COMPANION_ASSIST[id].name}</b><span>${COMPANION_ASSIST[id].desc}</span></div>
    <div class="center-actions"><button class="btn gold" data-action="companion-story-continue">并肩继续</button></div>`);
}
function showUpgrade(bossEssence=0){
  const choices=shuffle(UPGRADES).slice(0,3);
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#9a4d22;font-weight:900">BOSS 已净化</div>
    <h2>选择本草赐福</h2>
    <div class="boss-essence">BOSS药灵 +${bossEssence} · 药灵余额 ${save.essence}</div>
    <p style="text-align:center;margin-top:6px">赐福在本次旅程生效；药灵可在标题「药灵修炼殿」兑换永久属性。</p>
    <div class="upgrade-grid">${choices.map(u=>`
      <button class="up-card" data-action="upgrade" data-id="${u.id}">
        <div class="up-icon">${u.icon}</div><b>${u.name}</b><small>${u.desc}</small>
      </button>`).join('')}</div>`);
}
function chooseUpgrade(id){
  const u=UPGRADES.find(x=>x.id===id);if(!u)return;
  AudioEngine.sfx('heal');
  if(id==='power')run.power++;
  if(id==='vitality'){run.maxHp+=28;run.hp=run.maxHp;}
  if(id==='crit')run.crit+=.12;
  if(id==='energy')run.energyGain+=.3;
  if(id==='guard')run.guardBonus+=.12;
  if(id==='potion')run.potions+=2;
  run.upgrades.push(id);save.stats.upgrades++;checkAchievements();persist();closeModal();
  if(run.stage<CHAPTERS.length-1)startStage(run.stage+1);else playEnding();
}
function playEnding(){
  const scenes=[...ENDING];
  const he=HERO_ENDING[save.hero];if(he)scenes.splice(2,0,{bg:'valley',...he});
  playScenes(scenes,()=>{
    save.completed=true;save.stats.endings++;checkAchievements();persist();renderTitle();
    setTimeout(showNewGamePlus,350);
  });
}

/* ---------- 图鉴 ---------- */
function renderCodex(){
  const items=HERBS.map(h=>{
    const got=!!save.codex[h.id];
    return `<div class="codex-item ${got?'':'locked'}">
      <img src="${h.image}" alt="${got?h.name:'未识别药材'}" data-action="${got?'zoom-herb':'none'}" data-id="${h.id}">
      <b>${got?h.name:'？？？'}</b>
      ${got?'<small>已收录</small>':'<small>战斗中认出后解锁</small>'}
    </div>`;
  }).join('');
  openModal(`<h2>本草图鉴 ${Object.keys(save.codex).length}/${HERBS.length}</h2>
    <div class="codex-grid">${items}</div>
    <div class="center-actions" style="margin-top:14px"><button class="btn gold" data-action="close-modal">返回</button></div>`);
}
function unlock(id){if(!save.codex[id]){save.codex[id]=true;checkAchievements();persist();}}
function zoomHerb(id){
  const h=HERBS.find(x=>x.id===(id||battle?.question?.herbId));if(!h)return;
  const layer=document.createElement('div');layer.className='img-viewer';
  layer.innerHTML=`<button data-action="close-viewer">×</button><img src="${h.image}" alt="${h.name}">`;
  layer.addEventListener('click',e=>{if(e.target===layer||e.target.dataset.action==='close-viewer')layer.remove();});
  app.appendChild(layer);
}

/* ---------- 事件代理 ---------- */
app.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');if(!el)return;
  const action=el.dataset.action;
  if(action!=='story-next')AudioEngine.ensure();
  switch(action){
    case 'toggle-voice': save.voice=!save.voice;persist();if(!save.voice)Voice.stop();renderCurrentToggle();break;
    case 'toggle-sound': save.muted=!save.muted;persist();Music.applyMute();if(AudioEngine.master)AudioEngine.master.gain.value=save.muted?0:.12;break;
    case 'new-game': save.hero=null;renderHeroSelect();break;
    case 'pick-hero': save.hero=el.dataset.hero;persist();AudioEngine.sfx('select');renderHeroSelect();break;
    case 'confirm-hero':
      if(!save.hero)return;
      run=newRun(save.hero);save.maxStage=0;persist();
      playScenes(PROLOGUE,()=>playScenes(HERO_INTRO[save.hero],()=>startStage(0)));
      break;
    case 'continue':
      if(!save.hero){renderHeroSelect();return;}
      run=newRun(save.hero);startStage(clamp(save.maxStage||0,0,4));
      break;
    case 'title': Voice.stop();battle=null;story=null;renderTitle();break;
    case 'codex': renderCodex();break;
    case 'achievements': renderAchievements();break;
    case 'open-perm-title': renderPerma(null);break;
    case 'open-perm-reward': renderPerma('reward');break;
    case 'open-perm-defeat': renderPerma('retry');break;
    case 'buy-perm': buyPerm(el.dataset.id);break;
    case 'perm-retry': retryBattle();break;
    case 'companions': renderCompanions('title');break;
    case 'companion-panel': renderCompanions('battle');break;
    case 'companion-recruit': recruitCompanion(el.dataset.id,el.dataset.mode||'title');break;
    case 'companion-skill': useCompanionSkill(el.dataset.id);break;
    case 'companion-story-continue': {
      const cb=companionContinueCb;companionContinueCb=null;closeModal();cb&&cb();break;
    }
    case 'ng-plus': enterNewGamePlus();break;
    case 'close-modal':
      if(permReturn==='reward'&&lastMobReward){const reward=lastMobReward;permReturn=null;showMobReward(reward);}
      else {permReturn=null;closeModal();}
      break;
    case 'story-next': nextStory();break;
    case 'story-skip': finishStory();break;
    case 'answer': answer(+el.dataset.i);break;
    case 'skill': useSkill();break;
    case 'potion': usePotion();break;
    case 'retry': retryBattle();break;
    case 'next-encounter': advanceAfterReward();break;
    case 'upgrade': chooseUpgrade(el.dataset.id);break;
    case 'retreat':
      openModal(`<h2>撤回标题？</h2><p>当前战斗进度不会保留，但已解锁图鉴、成就和章节进度会保存。</p>
        <div class="center-actions"><button class="btn ghost" data-action="close-modal">继续战斗</button><button class="btn red" data-action="confirm-retreat">返回标题</button></div>`);
      break;
    case 'confirm-retreat': closeModal();battle=null;renderTitle();break;
    case 'zoom-herb': zoomHerb(el.dataset.id);break;
    case 'close-viewer': e.target.closest('.img-viewer')?.remove();break;
  }
});
function renderCurrentToggle(){
  const btn=$('[data-action="toggle-voice"]');if(btn)btn.textContent=save.voice?'🔊':'🔇';
  const sbtn=$('[data-action="story-skip"]'); // 剧情页按钮单独刷新文本
  if(story){const controls=$('.story-controls');if(controls){const b=controls.querySelector('[data-action="toggle-voice"]');if(b)b.textContent=save.voice?'配音开':'配音关';}}
}

/* 横屏提示 */
const rotate=document.createElement('div');rotate.id='rotateTip';
rotate.innerHTML=`<div class="rotate-icon">📱</div><b>请横屏游玩</b><span>横过来后可获得完整回合制战斗视野</span>`;
document.body.appendChild(rotate);

renderTitle();
setTimeout(checkAchievements, 500);
