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

const BOSSES = [
  {id:1,name:'蚀药瘴妖',place:'第一章 · 药王谷',type:'miasma',hp:150,atk:13,
    intro:'由变质药气与黑雾凝成的小妖，盘踞在药王谷山门。',
    attackLine:'瘴妖扬起黑色药雾，腐苦味扑面而来！'},
  {id:2,name:'枯叶药傀',place:'第二章 · 百草森林',type:'puppet',hp:235,atk:17,
    intro:'曾守护药田的木傀被魔气侵蚀，枯叶下仍残留着旧日药香。',
    attackLine:'药傀挥动枯藤，地面裂开交错的根须！'},
  {id:3,name:'寒髓冰魈',place:'第三章 · 千年雪岭',type:'ice',hp:330,atk:22,
    intro:'雪岭中的寒气与毒瘴结合，冰晶里封着被冻住的药草。',
    attackLine:'冰魈长啸，雪粒像银针一样席卷而来！'},
  {id:4,name:'丹炉炎魔',place:'第四章 · 赤焰丹遗迹',type:'furnace',hp:445,atk:27,
    intro:'失控丹火化成的炎魔，炉中还烧着未能成丹的药材。',
    attackLine:'炎魔掀开炉盖，赤红丹火冲天而起！'},
  {id:5,name:'蚀药之主',place:'终章 · 魔王城',type:'demon',hp:610,atk:33,
    intro:'冲破封印的魔王。它曾是司掌药籍的仙官，如今相信只有夺走百草，才能终结疾病与死亡。',
    attackLine:'蚀药之主展开黑金色的药典，瘴气化作巨浪压下！'}
];

const UPGRADES = [
  {id:'power',icon:'⚔️',name:'锋芒淬药',desc:'攻击伤害提高20%。'},
  {id:'vitality',icon:'❤️',name:'固本培元',desc:'生命上限提高28，并恢复全部生命。'},
  {id:'crit',icon:'🔥',name:'烈性药气',desc:'暴击率提高12%，暴击造成175%伤害。'},
  {id:'energy',icon:'🔷',name:'灵脉通畅',desc:'每次成功认药获得的技能能量提高30%。'},
  {id:'guard',icon:'🛡️',name:'卫气护体',desc:'防御成功时减伤效果额外提高12%。'},
  {id:'potion',icon:'🧪',name:'随身药囊',desc:'获得2瓶救命汤药，汤药可恢复45%生命。'}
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
  {id:'skill_first',icon:'✨',name:'绝技初醒',desc:'第一次成功释放职业技能。',target:1,metric:'skills'},
  {id:'skill_12',icon:'💫',name:'技能纯熟',desc:'累计成功释放12次技能。',target:12,metric:'skills'},
  {id:'potion_first',icon:'🧪',name:'药囊救命',desc:'第一次使用救命汤药。',target:1,metric:'potions'},
  {id:'upgrade_3',icon:'🎁',name:'本草赐福',desc:'累计选择3次强化。',target:3,metric:'upgrades'},
  {id:'upgrade_10',icon:'🌟',name:'赐福加身',desc:'累计选择10次强化。',target:10,metric:'upgrades'},
  {id:'boss_1',icon:'👾',name:'净化药王谷',desc:'击败蚀药瘴妖。',target:1,metric:'boss1'},
  {id:'boss_2',icon:'🗿',name:'百草归春',desc:'净化枯叶药傀。',target:1,metric:'boss2'},
  {id:'boss_3',icon:'❄️',name:'雪岭破冰',desc:'击败寒髓冰魈。',target:1,metric:'boss3'},
  {id:'boss_4',icon:'🔥',name:'丹火熄灭',desc:'击败丹炉炎魔。',target:1,metric:'boss4'},
  {id:'boss_5',icon:'👑',name:'药王的试炼',desc:'净化蚀药之主，完成主线。',target:1,metric:'boss5'},
  {id:'retry',icon:'🔄',name:'屡败屡战',desc:'战败后重新挑战BOSS。',target:1,metric:'retries'},
  {id:'ending',icon:'🌅',name:'百草重生',desc:'观看完整结局。',target:1,metric:'endings'}
];
