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
  skills:0, potions:0, upgrades:0, retries:0, endings:0,
  boss1:0,boss2:0,boss3:0,boss4:0,boss5:0
};
let save = loadSave();
save.stats = Object.assign({}, DEFAULT_STATS, save.stats||{});
save.achievements = save.achievements||{};
let run = null;
let battle = null;
let story = null;
let modalCloseCallback = null;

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

/* ---------- 音效与配音：全部程序合成/系统语音，无外部音频 ---------- */
const AudioEngine = {
  ctx:null, step:0, timer:null, mode:'title',
  ensure(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return;}
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    this.ctx=new AC(); this.master=this.ctx.createGain(); this.master.gain.value=save.muted?0:.16; this.master.connect(this.ctx.destination);
  },
  tone(freq,dur=.12,type='square',vol=.5,when=0){
    if(!this.ctx||save.muted)return;
    const t=this.ctx.currentTime+when,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.02);
  },
  sfx(name){
    this.ensure();
    if(name==='correct'){[523,659,784].forEach((f,i)=>this.tone(f,.12,'square',.45,i*.07));}
    if(name==='wrong'){this.tone(180,.22,'sawtooth',.35);this.tone(120,.25,'sawtooth',.25,.08);}
    if(name==='hit'){this.tone(90,.16,'sawtooth',.5);}
    if(name==='heal'){[392,523,659,784].forEach((f,i)=>this.tone(f,.16,'sine',.35,i*.08));}
    if(name==='skill'){[330,494,660,988].forEach((f,i)=>this.tone(f,.1,'square',.38,i*.055));}
    if(name==='victory'){[523,659,784,1046,784,1046].forEach((f,i)=>this.tone(f,.18,'square',.4,i*.12));}
    if(name==='defeat'){[330,262,208,156].forEach((f,i)=>this.tone(f,.28,'triangle',.4,i*.16));}
    if(name==='select'){this.tone(660,.07,'square',.25);}
  },
  startMusic(mode){
    this.mode=mode; this.ensure(); if(this.timer)clearInterval(this.timer);
    const bass=mode==='battle'?[110,110,147,98]:mode==='boss'?[82,82,110,73]:[131,147,165,147];
    const lead=mode==='battle'?[440,523,659,523,587,659,784,659]:mode==='boss'?[330,392,466,392,311,392,466,587]:[523,587,659,784,659,587,523,440];
    this.step=0;
    this.timer=setInterval(()=>{
      if(save.muted||!this.ctx)return;
      const i=this.step++;
      if(i%2===0)this.tone(bass[(i/2)%bass.length],.18,'triangle',.32);
      if(i%1===0)this.tone(lead[i%lead.length],.09,'square',.12);
    },230);
  },
  stopMusic(){if(this.timer)clearInterval(this.timer);this.timer=null;}
};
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
  app.innerHTML=`
  <section class="screen active bg bg-title" id="titleScreen">
    <div class="bg-layer"></div>
    <button class="icon-btn" data-action="toggle-voice" title="配音开关">${save.voice?'🔊':'🔇'}</button>
    <div class="title-heroes">${Object.keys(HEROES).map(k=>`<div class="sprite float" style="width:clamp(58px,9vw,104px);height:clamp(58px,9vw,104px)">${heroSVG(k)}</div>`).join('')}</div>
    <div class="title-wrap">
      <h1 class="game-logo">本草勇者传</h1>
      <div class="game-sub">药王的试炼 · 横版回合制RPG</div>
      <div class="title-actions">
        <button class="btn gold" data-action="new-game">${save.hero?'重新选择勇者':'开始试炼'}</button>
        ${save.hero&&(save.maxStage>0||save.completed)?`<button class="btn blue" data-action="continue">${save.completed?'重温最终战':'继续第 '+(save.maxStage+1)+' 章'}</button>`:''}
        <button class="btn ghost" data-action="achievements">成就（${Object.keys(save.achievements||{}).length}/${ACHIEVEMENTS.length}）</button>
        <button class="btn ghost" data-action="codex">本草图鉴（${Object.keys(save.codex).length}/${HERBS.length}）</button>
      </div>
    </div>
    <div class="title-foot">建议横屏游玩 · 认对药名才能攻击/防御 · 配音由开源 Piper 语音模型生成</div>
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
            <div class="sprite">${heroSVG(k)}</div>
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
  Voice.speak(`${sc.who?sc.who+'：':''}${sc.text}`);
  const bg=sc.bg||CHAPTERS[run?.stage||0]?.bg||'valley';
  const isLeft=sc.side!=='right';
  const speaker=sc.who||'旁白';
  const portrait = ['林砚','苏芷','陆玄','石磐'].includes(sc.who)
    ? heroSVG(Object.keys(HEROES).find(k=>HEROES[k].name===sc.who))
    : (sc.who==='蚀药之主'?bossSVG('demon'):sc.who==='蚀药瘴妖'?bossSVG('miasma'):sc.who==='枯叶药傀'?bossSVG('puppet'):sc.who==='寒髓冰魈'?bossSVG('ice'):sc.who==='丹炉炎魔'?bossSVG('furnace'):'');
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

/* ---------- 战斗 ---------- */
function newRun(){
  const h=HEROES[save.hero];
  run={stage:save.maxStage||0,maxHp:100,hp:100,atk:18,potions:3,energy:30,
    power:0,crit:.10,energyGain:1,guardBonus:0,empowered:false,upgrades:[]};
  return run;
}
function startStage(i){
  if(i>=CHAPTERS.length){playEnding();return;}
  run.stage=i;save.maxStage=i;persist();
  const ch=CHAPTERS[i];
  playScenes(ch.intro.map(s=>Object.assign({bg:ch.bg},s)),()=>{
    playScenes(ch.before.map(s=>Object.assign({bg:ch.bg},s)),()=>startBattle(i));
  });
}
function startBattle(i){
  const b=BOSSES[i];
  const hp=Math.round(b.hp*(1+i*.08));
  battle={index:i,boss:b,enemyMax:hp,enemyHp:hp,enemyAtk:Math.round(b.atk*(1+i*.04)),
    phase:'player',question:null,busy:false,shield:0,guardTurns:0,vulnTurns:0,pendingSkill:null,log:'辨出药材名称，发动攻击！'};
  AudioEngine.startMusic(i===4?'boss':'battle');
  renderBattleShell();
  nextPlayerQuestion();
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
        <div class="hud-card right">
          <div class="hud-name"><b id="enemyName"></b><span id="enemyHpText"></span></div>
          <div class="hpbar"><i id="enemyHpBar"></i></div>
        </div>
      </div>
      <div class="battle-stage" id="battleStage">
        <div class="bg bg-${CHAPTERS[battle.index].bg}"></div>
        <div class="buff-row" id="buffRow"></div>
        <div class="intent" id="intentText"></div>
        <div class="fighter hero" id="heroFighter">${heroSVG(save.hero)}</div>
        <div class="fighter enemy" id="enemyFighter">${bossSVG(battle.boss.type)}</div>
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
  $('#enemyName').textContent=`${battle.boss.icon||'👹'} ${battle.boss.name}`;
  $('#enemyHpText').textContent=`${Math.max(0,Math.round(battle.enemyHp))}/${battle.enemyMax}`;
  $('#enemyHpBar').style.width=`${clamp(battle.enemyHp/battle.enemyMax*100,0,100)}%`;
  $('#stageLabel').innerHTML=`${battle.boss.place}<br>威胁 ${'★'.repeat(battle.index+1)}`;
  $('#intentText').textContent=battle.phase==='enemy'?`敌方回合：${battle.boss.attackLine}`:'你的回合：认药成功即可攻击';
  const buffs=[];
  if(battle.shield>0)buffs.push(`药盾 ${Math.round(battle.shield)}`);
  if(battle.guardTurns>0)buffs.push(`减伤 ${battle.guardTurns}回合`);
  if(battle.vulnTurns>0)buffs.push(`易伤 ${battle.vulnTurns}回合`);
  if(run.empowered)buffs.push('药心强化');
  $('#buffRow').innerHTML=buffs.map(x=>`<span class="buff">${x}</span>`).join('');
  const skill=HEROES[save.hero].skill;
  $('#commandRow').innerHTML=`
    <button class="btn small skill-btn ${run.energy>=skill.cost?'ready':''}" data-action="skill" ${run.energy>=skill.cost?'':'disabled'}>${skill.name} ${skill.cost}</button>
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
  battle.phase='player';battle.pendingSkill=null;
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
      let label='';
      const skill=battle.pendingSkill;
      if(skill){
        AudioEngine.sfx('skill');
        if(save.hero==='sword'){dmg=Math.round(dmg*2.3);run.empowered=true;label=HEROES.sword.skill.name;}
        if(save.hero==='talisman'){dmg=Math.round(dmg*1.8);battle.vulnTurns=2;label=HEROES.talisman.skill.name;}
        if(save.hero==='herb'){
          dmg=0;const heal=Math.round(run.maxHp*.22+18);run.hp=clamp(run.hp+heal,0,run.maxHp);battle.shield+=18;
          floatText('#heroFighter',`+${heal}`,'heal');AudioEngine.sfx('heal');label=HEROES.herb.skill.name;
        }
        if(save.hero==='shield'){
          dmg=0;battle.shield+=34;battle.guardTurns=2;floatText('#heroFighter','药盾+34','block');label=HEROES.shield.skill.name;
        }
        run.energy=Math.max(0,run.energy-HEROES[save.hero].skill.cost);
        save.stats.skills++;checkAchievements();
      }else{
        let crit=Math.random()<run.crit;
        if(run.empowered){crit=true;run.empowered=false;}
        if(crit){dmg=Math.round(dmg*1.75);floatText('#enemyFighter','暴击 '+dmg);}else floatText('#enemyFighter','-'+dmg);
      }
      if(battle.vulnTurns>0 && dmg>0)dmg=Math.round(dmg*1.25);
      if(dmg>0){
        battle.enemyHp=Math.max(0,battle.enemyHp-dmg);
        animate('#enemyFighter','hit');animate('#heroFighter','attack-right');
      }
      if(label)setLog(dmg>0?`${label}命中！造成 ${dmg} 点伤害。`:`${label}生效！`);
      else setLog(`认药正确！攻击造成 ${dmg} 点伤害。`);
      if(battle.vulnTurns>0)battle.vulnTurns--;
      updateHUD();
      if(battle.enemyHp<=0){setTimeout(victory,850);return;}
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
      battle.hp=run.hp=clamp(run.hp-dmg,0,run.maxHp);
      animate('#heroFighter','hit');AudioEngine.sfx('hit');
      floatText('#heroFighter',absorbed>0?`盾挡${absorbed} -${dmg}`:`-${dmg}`,'block');
      setLog(`防御成功！伤害大幅降低${absorbed?`，药盾抵挡 ${absorbed}`:''}。`);
      run.energy=clamp(run.energy+20*run.energyGain,0,100);
      if(battle.guardTurns>0)battle.guardTurns--;
    }else{
      let absorbed=Math.min(battle.shield,raw);battle.shield-=absorbed;raw-=absorbed;
      run.hp=clamp(run.hp-raw,0,run.maxHp);
      animate('#heroFighter','hit');AudioEngine.sfx('hit');floatText('#heroFighter',`-${raw}`);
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
  run.potions--;const heal=Math.round(run.maxHp*.45);run.hp=clamp(run.hp+heal,0,run.maxHp);
  save.stats.potions++;checkAchievements();
  AudioEngine.sfx('heal');floatText('#heroFighter',`+${heal}`,'heal');setLog('喝下汤药，恢复生命。敌方回合开始！');updateHUD();
  battle.busy=true;setTimeout(nextEnemyQuestion,850);
}
function victory(){
  if(!battle)return;
  AudioEngine.sfx('victory');AudioEngine.stopMusic();
  animate('#enemyFighter','dead');
  const i=battle.index;
  save.maxStage=Math.max(save.maxStage,i+1);if(i===4)save.completed=true;
  save.stats[`boss${i+1}`]=1;checkAchievements();persist();
  setTimeout(()=>{
    playScenes(CHAPTERS[i].after.map(s=>Object.assign({bg:CHAPTERS[i].bg},s)),()=>{
      if(i<4)showUpgrade();else playEnding();
    });
  },900);
}
function defeat(){
  if(!battle)return;
  AudioEngine.sfx('defeat');AudioEngine.stopMusic();animate('#heroFighter','dead');
  setTimeout(()=>{
    openModal(`<h2>勇者倒下了</h2><p>辨错的药性化作瘴气，但药王的试炼不会因此结束。重新稳住呼吸，再辨一次。</p>
      <div class="center-actions">
        <button class="btn gold" data-action="retry">重新挑战</button>
        <button class="btn ghost" data-action="title">返回标题</button>
      </div>`);
  },900);
}
function retryBattle(){
  closeModal();run.hp=run.maxHp;run.energy=Math.max(run.energy,35);battle=null;
  save.stats.retries++;checkAchievements();persist();startBattle(run.stage);
}
function showUpgrade(){
  const choices=shuffle(UPGRADES).slice(0,3);
  openModal(`<div class="upgrade-kicker" style="text-align:center;color:#9a4d22;font-weight:900">BOSS 已净化</div>
    <h2>选择本草赐福</h2><p style="text-align:center;margin-top:0">强化会在本次旅程后续战斗中持续生效。</p>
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
  playScenes(scenes,()=>{save.completed=true;save.stats.endings++;checkAchievements();persist();renderTitle();});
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
    case 'toggle-sound': save.muted=!save.muted;persist();if(AudioEngine.master)AudioEngine.master.gain.value=save.muted?0:.16;break;
    case 'new-game': save.hero=null;renderHeroSelect();break;
    case 'pick-hero': save.hero=el.dataset.hero;persist();AudioEngine.sfx('select');renderHeroSelect();break;
    case 'confirm-hero':
      if(!save.hero)return;
      run=newRun(save.hero);save.maxStage=0;persist();
      playScenes(PROLOGUE,()=>playScenes(HERO_INTRO[save.hero],()=>startStage(0)));
      break;
    case 'continue':
      if(!save.hero){renderHeroSelect();return;}
      run=newRun(save.hero);startStage(save.completed?4:save.maxStage);
      break;
    case 'title': Voice.stop();battle=null;story=null;renderTitle();break;
    case 'codex': renderCodex();break;
    case 'achievements': renderAchievements();break;
    case 'close-modal': closeModal();break;
    case 'story-next': nextStory();break;
    case 'story-skip': finishStory();break;
    case 'answer': answer(+el.dataset.i);break;
    case 'skill': useSkill();break;
    case 'potion': usePotion();break;
    case 'retry': retryBattle();break;
    case 'upgrade': chooseUpgrade(el.dataset.id);break;
    case 'retreat':
      openModal(`<h2>撤回标题？</h2><p>当前BOSS战进度不会保留，但已解锁图鉴和章节进度会保存。</p>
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
