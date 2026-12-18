// 药材基础知识（用于攻防辨药；功效为常见教材表述，不构成诊疗建议）
const HERB_DETAILS = {
  1:{name:'山药',nature:'甘，平',meridian:'脾、肺、肾经',effect:'补脾养胃，生津益肺，补肾涩精',short:'补脾养胃、生津益肺'},
  2:{name:'铁皮石斛',nature:'甘，微寒',meridian:'胃、肾经',effect:'益胃生津，滋阴清热',short:'益胃生津、滋阴清热'},
  3:{name:'胖大海',nature:'甘，寒',meridian:'肺、大肠经',effect:'清热润肺，利咽开音，润肠通便',short:'清热润肺、利咽开音'},
  4:{name:'白果',nature:'甘、苦、涩，平；有毒',meridian:'肺、肾经',effect:'敛肺定喘，止带缩尿',short:'敛肺定喘、止带缩尿'},
  5:{name:'山茱萸',nature:'酸、涩，微温',meridian:'肝、肾经',effect:'补益肝肾，收涩固脱',short:'补益肝肾、收涩固脱'},
  6:{name:'乌梅',nature:'酸、涩，平',meridian:'肝、脾、肺、大肠经',effect:'敛肺涩肠，生津安蛔',short:'敛肺涩肠、生津安蛔'},
  7:{name:'天冬',nature:'甘、苦，寒',meridian:'肺、肾经',effect:'养阴润燥，清肺生津',short:'养阴润燥、清肺生津'},
  8:{name:'赤小豆',nature:'甘、酸，平',meridian:'心、小肠经',effect:'利水消肿，解毒排脓',short:'利水消肿、解毒排脓'},
  9:{name:'阿胶',nature:'甘，平',meridian:'肺、肝、肾经',effect:'补血滋阴，润燥止血',short:'补血滋阴、润燥止血'},
  10:{name:'荷叶',nature:'苦，平',meridian:'肝、脾、胃经',effect:'清暑化湿，升发清阳，凉血止血',short:'清暑化湿、升发清阳'},
  11:{name:'杜仲叶',nature:'微辛，温',meridian:'肝、肾经',effect:'补肝肾，强筋骨',short:'补肝肾、强筋骨'},
  12:{name:'芡实',nature:'甘、涩，平',meridian:'脾、肾经',effect:'益肾固精，补脾止泻，除湿止带',short:'益肾固精、补脾止泻'},
  13:{name:'牡蛎',nature:'咸，微寒',meridian:'肝、胆、肾经',effect:'重镇安神，潜阳补阴，软坚散结',short:'重镇安神、潜阳补阴'},
  14:{name:'麦冬',nature:'甘、微苦，微寒',meridian:'心、肺、胃经',effect:'养阴生津，润肺清心',short:'养阴生津、润肺清心'},
  15:{name:'灵芝',nature:'甘，平',meridian:'心、肺、肝、肾经',effect:'补气安神，止咳平喘',short:'补气安神、止咳平喘'},
  16:{name:'地黄',nature:'甘，寒',meridian:'心、肝、肾经',effect:'清热凉血，养阴生津',short:'清热凉血、养阴生津'},
  17:{name:'酸枣仁',nature:'甘、酸，平',meridian:'心、肝、胆经',effect:'养心补肝，宁心安神，敛汗生津',short:'养心补肝、宁心安神'},
  18:{name:'龙眼肉',nature:'甘，温',meridian:'心、脾经',effect:'补益心脾，养血安神',short:'补益心脾、养血安神'},
  19:{name:'当归',nature:'甘、辛，温',meridian:'肝、心、脾经',effect:'补血活血，调经止痛，润肠通便',short:'补血活血、调经止痛'},
  20:{name:'黄精',nature:'甘，平',meridian:'脾、肺、肾经',effect:'补气养阴，健脾润肺益肾',short:'补气养阴、健脾润肺'},
  21:{name:'玉竹',nature:'甘，微寒',meridian:'肺、胃经',effect:'养阴润燥，生津止渴',short:'养阴润燥、生津止渴'},
  22:{name:'益智仁',nature:'辛，温',meridian:'肾、脾经',effect:'暖肾固精缩尿，温脾止泻摄唾',short:'暖肾固精、温脾止泻'},
  23:{name:'桑椹',nature:'甘、酸，寒',meridian:'心、肝、肾经',effect:'滋阴补血，生津润燥',short:'滋阴补血、生津润燥'},
  24:{name:'百合',nature:'甘，寒',meridian:'心、肺经',effect:'养阴润肺，清心安神',short:'养阴润肺、清心安神'},
  25:{name:'天麻',nature:'甘，平',meridian:'肝经',effect:'息风止痉，平抑肝阳，祛风通络',short:'息风止痉、平抑肝阳'},
  26:{name:'西洋参',nature:'甘、微苦，凉',meridian:'心、肺、肾经',effect:'补气养阴，清热生津',short:'补气养阴、清热生津'},
  27:{name:'党参',nature:'甘，平',meridian:'脾、肺经',effect:'健脾益肺，养血生津',short:'健脾益肺、养血生津'},
  28:{name:'白扁豆',nature:'甘，微温',meridian:'脾、胃经',effect:'健脾化湿，和中消暑',short:'健脾化湿、和中消暑'},
  29:{name:'甘草',nature:'甘，平',meridian:'心、肺、脾、胃经',effect:'补脾益气，清热解毒，祛痰止咳，调和诸药',short:'补脾益气、清热解毒'},
  30:{name:'黄芪',nature:'甘，微温',meridian:'脾、肺经',effect:'补气升阳，固表止汗，利水消肿，生津养血',short:'补气升阳、固表止汗'}
};

const HEROES = {
  sword:{
    name:'林砚', role:'破邪剑修', icon:'sword', color:'#5aa7e8',
    bg:'曾在药王谷外学剑，师父被瘴气所伤后，他把药香铸进剑锋。嘴硬心软，相信剑能斩妖，也能护住煎药的炉火。',
    skill:{name:'破邪斩',cost:40,desc:'辨药成功后造成230%攻击伤害，并进入“药心”强化。'}
  },
  herb:{
    name:'苏芷', role:'回春药师', icon:'herb', color:'#65c96b',
    bg:'百草世家最年轻的尝药人，能凭气味分辨药材。她见过太多因瘴气枯萎的药田，因此绝不允许同伴在自己面前倒下。',
    skill:{name:'灵苗回春',cost:38,desc:'辨药成功后恢复大量生命，并获得一层药盾。'}
  },
  talisman:{
    name:'陆玄', role:'符箓道医', icon:'talisman', color:'#a678e8',
    bg:'白天抄方，夜里画符的道医弟子。他相信经络与符箓都是天地间的秩序，擅长用雷符撕开魔物的瘴气护甲。',
    skill:{name:'五雷破瘴符',cost:42,desc:'辨药成功后造成法术伤害，并使BOSS两回合内受到更多伤害。'}
  },
  shield:{
    name:'石磐', role:'镇岳护卫', icon:'shield', color:'#e0a64e',
    bg:'药王谷旧药圃的守山人，身躯像被山风磨硬的岩石。他不善言辞，却总在魔物扑向药师时第一个挡在前面。',
    skill:{name:'镇岳药盾',cost:36,desc:'辨药成功后获得厚盾，并在两回合内大幅降低受到的伤害。'}
  }
};

const COMPANION_ORDER = ['sword','herb','talisman','shield'];
const COMPANION_ASSIST = {
  sword:{name:'协战·破邪斩',cd:3,mult:1.65,fx:'skill-sword',desc:'造成165%攻击伤害，冷却3回合。'},
  herb:{name:'协战·灵苗回春',cd:3,heal:.15,shield:14,fx:'heal',desc:'恢复15%最大生命并获得14点药盾，冷却3回合。'},
  talisman:{name:'协战·五雷符',cd:3,mult:1.35,fx:'skill-thunder',vuln:1,desc:'造成135%伤害，并使敌人1回合内易伤，冷却3回合。'},
  shield:{name:'协战·镇岳盾',cd:3,shield:24,guard:1,fx:'shield',desc:'获得24点药盾并在1回合内减伤，冷却3回合。'}
};

const BOSSES = [
  {id:1,name:'蚀药瘴妖',place:'第一章 · 药王谷',type:'miasma',sprite:{sheet:'monsters',row:6},hp:150,atk:13,
    intro:'由变质药气与黑雾凝成的妖物，盘踞在药王谷山门。',
    attackLine:'瘴妖扬起黑色药雾，腐苦味扑面而来！',
    phases:[{at:.5,name:'瘴气暴走',atkMult:1.14,line:'药核剧烈跳动，瘴气化作尖刺！'}]},
  {id:2,name:'枯叶药傀',place:'第二章 · 百草森林',type:'puppet',sprite:{sheet:'monsters',row:10},hp:235,atk:17,
    intro:'曾守护药田的木傀被魔气侵蚀，枯叶下仍残留着旧日药香。',
    attackLine:'药傀挥动枯藤，地面裂开交错的根须！',
    phases:[{at:.55,name:'枯藤狂舞',atkMult:1.13,line:'无数根须破地而出，枯叶如刀旋转。'},{at:.22,name:'残木死战',atkMult:1.18,line:'药傀胸口的旧药印亮起，行动变得更加沉重凶狠。'}]},
  {id:3,name:'寒髓冰魈',place:'第三章 · 千年雪岭',type:'ice',sprite:{sheet:'monsters',row:9},hp:330,atk:22,
    intro:'雪岭中的寒气与毒瘴结合，冰晶里封着被冻住的药草。',
    attackLine:'冰魈长啸，雪粒像银针一样席卷而来！',
    phases:[{at:.5,name:'寒潮领域',atkMult:1.15,line:'温度骤降，冰魈的轮廓被暴风雪放大。'},{at:.22,name:'冰魄爆裂',atkMult:1.2,line:'它将封在体内的寒髓全部点燃，冰晶四处炸裂。'}]},
  {id:4,name:'丹炉炎魔',place:'第四章 · 赤焰丹遗迹',type:'furnace',sprite:{sheet:'monsters',row:12},hp:445,atk:27,
    intro:'失控丹火化成的炎魔，炉中还烧着未能成丹的药材。',
    attackLine:'炎魔掀开炉盖，赤红丹火冲天而起！',
    phases:[{at:.55,name:'百药焚炉',atkMult:1.16,line:'丹炉中传出药材爆裂声，火浪一层高过一层。'},{at:.22,name:'炎魔崩炉',atkMult:1.22,line:'炉壁裂开，白热火焰化作巨兽虚影扑来。'}]},
  {id:5,name:'蚀药之主',place:'终章 · 魔王城',type:'demon',sprite:{sheet:'monsters',row:11},hp:610,atk:33,
    intro:'冲破封印的魔王。它曾是司掌药籍的仙官，如今相信只有夺走百草，才能终结疾病与死亡。',
    attackLine:'蚀药之主展开黑金色的药典，瘴气化作巨浪压下！',
    phases:[{at:.66,name:'药典崩解',atkMult:1.14,line:'黑金色药页飞舞，魔王的声音在大殿中层层回响。'},{at:.33,name:'蚀药真身',atkMult:1.2,line:'王冠裂开，它终于释放出被封印的魔龙药核。'}],
    revive:{name:'蚀药魔龙·终焉形态',type:'dragon',sprite:{sheet:'monsters',row:12},hp:.58,atkMult:1.18,line:'药籍与瘴气凝成魔龙，第二条生命从黑火中苏醒！'}}
];

// 每章 BOSS 前的普通怪与精英怪；row 对应开源像素精灵表行号
const ENCOUNTERS = [
  [
    {kind:'mob',name:'迷药雾灵',type:'miasma',sprite:{sheet:'monsters',row:7},hp:62,atk:9,spirit:20,potionChance:.18},
    {kind:'elite',name:'乱方妖道',type:'cultist',sprite:{sheet:'monsters',row:3},hp:112,atk:12,spirit:60,potionChance:1,atkBonus:1}
  ],
  [
    {kind:'mob',name:'枯叶药菌',type:'forest',sprite:{sheet:'monsters',row:8},hp:88,atk:12,spirit:28,potionChance:.2},
    {kind:'elite',name:'腐根行尸',type:'puppet',sprite:{sheet:'monsters',row:2},hp:158,atk:15,spirit:75,potionChance:1,atkBonus:1}
  ],
  [
    {kind:'mob',name:'雪窟毒蛛',type:'ice',sprite:{sheet:'monsters',row:5},hp:118,atk:16,spirit:36,potionChance:.22},
    {kind:'elite',name:'冰翼石像鬼',type:'ice',sprite:{sheet:'monsters',row:9},hp:210,atk:19,spirit:90,potionChance:1,atkBonus:2}
  ],
  [
    {kind:'mob',name:'丹火小魔',type:'furnace',sprite:{sheet:'monsters',row:4},hp:150,atk:20,spirit:46,potionChance:.24},
    {kind:'elite',name:'爆丹药眼',type:'furnace',sprite:{sheet:'monsters',row:6},hp:265,atk:23,spirit:110,potionChance:1,atkBonus:2}
  ],
  [
    {kind:'mob',name:'王城怨魂',type:'demon',sprite:{sheet:'monsters',row:1},hp:185,atk:24,spirit:58,potionChance:.26},
    {kind:'elite',name:'蚀药祭司',type:'demon',sprite:{sheet:'monsters',row:3},hp:330,atk:28,spirit:140,potionChance:1,atkBonus:2}
  ]
];

const UPGRADES = [
  {id:'power',icon:'⚔️',name:'锋芒淬药',desc:'攻击伤害提高20%。'},
  {id:'vitality',icon:'❤️',name:'固本培元',desc:'生命上限提高28，并恢复全部生命。'},
  {id:'crit',icon:'🔥',name:'烈性药气',desc:'暴击率提高12%，暴击造成175%伤害。'},
  {id:'energy',icon:'🔷',name:'灵脉通畅',desc:'每次成功认药获得的技能能量提高30%。'},
  {id:'guard',icon:'🛡️',name:'卫气护体',desc:'防御成功时减伤效果额外提高12%。'},
  {id:'potion',icon:'🧪',name:'随身药囊',desc:'获得2瓶救命汤药，汤药可恢复45%生命。'}
];

// 跨章节、跨重开保留的永久修炼；等级保存在同一个浏览器存档中
const PERM_UPGRADES = [
  {id:'hp',icon:'❤️',name:'固本培元',max:10,per:14,unit:'最大生命',desc:lv=>`每级最大生命 +14，当前共 +${lv*14}`},
  {id:'atk',icon:'⚔️',name:'本草攻伐',max:10,per:3,unit:'攻击',desc:lv=>`每级攻击 +3，当前共 +${lv*3}`},
  {id:'guard',icon:'🛡️',name:'卫气心法',max:8,per:.02,unit:'减伤',desc:lv=>`每级防御减伤 +2%，当前共 +${lv*2}%`},
  {id:'crit',icon:'🔥',name:'慧眼识药',max:8,per:.025,unit:'暴击率',desc:lv=>`每级暴击率 +2.5%，当前共 +${Math.round(lv*2.5*10)/10}%`},
  {id:'potion',icon:'🧪',name:'良药熟成',max:5,per:.06,unit:'汤药效果',desc:lv=>`每级汤药恢复量 +6%，当前共 +${lv*6}%`},
  {id:'energy',icon:'🔷',name:'灵脉初通',max:5,per:8,unit:'初始能量',desc:lv=>`每级开局技能能量 +8，当前共 +${lv*8}`}
];

const ACHIEVEMENTS = [
  {id:'first_attack',icon:'🌱',name:'第一缕药香',desc:'第一次攻击认药成功。',target:1,metric:'attackCorrect'},
  {id:'correct_20',icon:'📖',name:'识药新手',desc:'累计20次认药成功。',target:20,metric:'totalCorrect'},
  {id:'correct_80',icon:'🎓',name:'本草学徒',desc:'累计80次认药成功。',target:80,metric:'totalCorrect'},
  {id:'codex_10',icon:'🍃',name:'小有所识',desc:'解锁10味药材图鉴。',target:10,metric:'codex'},
  {id:'codex_20',icon:'🌿',name:'百草入门',desc:'解锁20味药材图鉴。',target:20,metric:'codex'},
  {id:'codex_all',icon:'📚',name:'本草大成',desc:'解锁全部30味药材。',target:30,metric:'codex'},
  {id:'first_guard',icon:'🛡️',name:'第一次守住',desc:'第一次防御认药成功。',target:1,metric:'defenseCorrect'},
  {id:'guard_15',icon:'🪨',name:'不动如山',desc:'累计15次防御成功。',target:15,metric:'defenseCorrect'},
  {id:'streak_5',icon:'🔥',name:'连续辨真',desc:'连续5次认药成功。',target:5,metric:'bestStreak'},
  {id:'mob_first',icon:'👾',name:'药雾退散',desc:'击败第一只普通魔物。',target:1,metric:'mobs'},
  {id:'elite_first',icon:'💀',name:'精英讨伐',desc:'击败一只精英魔物。',target:1,metric:'elites'},
  {id:'phase_first',icon:'🔥',name:'逼出真身',desc:'第一次触发BOSS阶段变化。',target:1,metric:'phases'},
  {id:'skill_first',icon:'✨',name:'绝技初醒',desc:'第一次成功释放职业技能。',target:1,metric:'skills'},
  {id:'skill_12',icon:'💫',name:'技能纯熟',desc:'累计成功释放12次技能。',target:12,metric:'skills'},
  {id:'potion_first',icon:'🧪',name:'药囊救命',desc:'第一次使用救命汤药。',target:1,metric:'potions'},
  {id:'upgrade_3',icon:'🎁',name:'本草赐福',desc:'累计选择3次强化。',target:3,metric:'upgrades'},
  {id:'upgrade_10',icon:'🌟',name:'赐福加身',desc:'累计选择10次强化。',target:10,metric:'upgrades'},
  {id:'perm_first',icon:'🌳',name:'药脉初通',desc:'完成第一次永久修炼。',target:1,metric:'permUpgrades'},
  {id:'perm_10',icon:'🏔️',name:'本草根基',desc:'累计完成10级永久修炼。',target:10,metric:'permUpgrades'},
  {id:'companion_first',icon:'🤝',name:'结伴同行',desc:'解锁第一位同行伙伴。',target:1,metric:'companions'},
  {id:'ng_first',icon:'🔁',name:'轮回药心',desc:'进入一次多周目试炼。',target:1,metric:'ngClears'},
  {id:'boss_1',icon:'👾',name:'净化药王谷',desc:'击败蚀药瘴妖。',target:1,metric:'boss1'},
  {id:'boss_2',icon:'🗿',name:'百草归春',desc:'净化枯叶药傀。',target:1,metric:'boss2'},
  {id:'boss_3',icon:'❄️',name:'雪岭破冰',desc:'击败寒髓冰魈。',target:1,metric:'boss3'},
  {id:'boss_4',icon:'🔥',name:'丹火熄灭',desc:'击败丹炉炎魔。',target:1,metric:'boss4'},
  {id:'boss_5',icon:'👑',name:'药王的试炼',desc:'净化蚀药之主，完成主线。',target:1,metric:'boss5'},
  {id:'retry',icon:'🔄',name:'屡败屡战',desc:'战败后重新挑战BOSS。',target:1,metric:'retries'},
  {id:'ending',icon:'🌅',name:'百草重生',desc:'观看完整结局。',target:1,metric:'endings'}
];
