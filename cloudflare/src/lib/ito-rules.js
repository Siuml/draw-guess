// Pure rules and helpers for 《命悬一线 · 二次元线》 (Ito Anime Online)

export const ITO_THEME_PACKS = [
  { id: "anime", label: "🎴 二次元 / 动漫", description: "战力、厨力、名场面与情绪刀子" },
  { id: "game", label: "🎮 游戏玩家", description: "强度党、肝度、血压与联机体验" },
  { id: "party", label: "🏠 日常生活", description: "美食、动物、天气与生活常见元素" },
  { id: "campus", label: "🏫 校园生活", description: "早八、食堂、宿舍、考试与课间日常" },
  { id: "literature", label: "📚 文学名著 & 经典", description: "人物魅力、命运悲剧与阅读门槛" }
];

const ANIME_THEMES_RAW = [
  // ⚔️ 战力与世界观
  { id: "battle-power", category: "战力与世界观", text: "单体战斗力 / 拆家能力", lowHint: "战五渣路人", highHint: "灭世级天花板" },
  { id: "isekai-survive", category: "战力与世界观", text: "把 TA 丢进异世界能活多久", lowHint: "落地成盒", highHint: "当场建国称王" },
  { id: "villain-pressure", category: "战力与世界观", text: "反派/Boss 登场时的压迫感", lowHint: "搞笑役小喽啰", highHint: "让人呼吸一滞" },
  { id: "budget-burn", category: "战力与世界观", text: "某场打戏或名场面的经费燃烧程度", lowHint: "PPT 静止帧", highHint: "燃烧整季预算" },
  { id: "ability-side-effect", category: "战力与世界观", text: "超能力副作用的离谱程度", lowHint: "几乎没代价", highHint: "放一次大招人没了" },
  { id: "iq-scheme", category: "战力与世界观", text: "智商与算计能力（含反派）", lowHint: "单细胞热血", highHint: "算到十层之后" },
  { id: "world-danger", category: "战力与世界观", text: "某个动漫世界的生存危险度", lowHint: "日常喝茶番", highHint: "出门就领便当" },
  { id: "pet-power", category: "战力与世界观", text: "作为吉祥物/宠物的战斗力", lowHint: "只会卖萌吃饭", highHint: "一脚踢爆反派" },

  // 💖 厨力与好感
  { id: "deskmate", category: "厨力与好感", text: "想当 TA 同桌/室友的程度", lowHint: "天天想换座位", highHint: "这辈子赖着不走了" },
  { id: "confession-doki", category: "厨力与好感", text: "被 TA 当面表白时的心动值", lowHint: "礼貌婉拒报警", highHint: "原地升天当场答应" },
  { id: "tsundere", category: "厨力与好感", text: "傲娇 / 嘴硬心软浓度", lowHint: "直球打满", highHint: "八百层嘴硬护盾" },
  { id: "team-leader", category: "厨力与好感", text: "适合当咱们团建队长的程度", lowHint: "带队全员迷路", highHint: "靠谱到躺平即可" },
  { id: "trustworthy", category: "厨力与好感", text: "把秘密告诉 TA 的放心程度", lowHint: "明天全校皆知", highHint: "带进棺材不泄露" },
  { id: "popularity", category: "厨力与好感", text: "角色出圈程度 / 路人熟知度", lowHint: "冷门宝藏角色", highHint: "不看番都认识" },
  { id: "white-moonlight", category: "厨力与好感", text: "白月光 / 意难平指数", lowHint: "看完就忘", highHint: "十年后想起来还疼" },
  { id: "cute-level", category: "厨力与好感", text: "让人想云吸/rua 一把的可爱度", lowHint: "高冷勿近", highHint: "萌到血条清空" },

  // 🤣 名场面与吐槽
  { id: "cringe-moment", category: "名场面与吐槽", text: "社死名场面的尴尬程度", lowHint: "微尴尬能圆过去", highHint: "连夜搬离地球" },
  { id: "chuunibyou", category: "名场面与吐槽", text: "台词/造型的中二指数", lowHint: "朴实无华打工人", highHint: "脚趾抠出三室一厅" },
  { id: "danmaku-density", category: "名场面与吐槽", text: "某一幕的弹幕刷屏密度", lowHint: "零星飘过", highHint: "完全看不见画面" },
  { id: "binge-level", category: "名场面与吐槽", text: "让人熬夜通宵补番的上头程度", lowHint: "助眠神器", highHint: "不知不觉天亮了" },
  { id: "meal-companion", category: "名场面与吐槽", text: "作品/剧情的下饭程度", lowHint: "看完没胃口", highHint: "能多炫三碗饭" },
  { id: "meme-potential", category: "名场面与吐槽", text: "当表情包/玩梗的泛用度", lowHint: "无人问津", highHint: "聊天必备顶流梗" },
  { id: "lazy-level", category: "名场面与吐槽", text: "角色摆烂/咸鱼的程度", lowHint: "超级卷王", highHint: "躺平祖师爷" },

  // 😭 剧情与情绪
  { id: "tear-jerker", category: "剧情与情绪", text: "刀子/催泪浓度", lowHint: "全程嘿嘿笑", highHint: "哭湿两包纸巾" },
  { id: "stomachache", category: "剧情与情绪", text: "胃疼修罗场的危险度", lowHint: "纯爱双向奔赴", highHint: "全员败犬互相伤害" },
  { id: "plot-twist", category: "剧情与情绪", text: "剧情反转的震撼程度", lowHint: "一眼猜到大结局", highHint: "大脑当场宕机重启" },
  { id: "opening-hype", category: "剧情与情绪", text: "OP/处刑曲响起时的燃度", lowHint: "直接跳过片头", highHint: "全身起鸡皮疙瘩" },
  { id: "ending-regret", category: "剧情与情绪", text: "烂尾/让人血压升高的程度", lowHint: "神作完美收官", highHint: "恨不得寄刀片" },
  { id: "co-op-chaos", category: "剧情与情绪", text: "让两位角色组队出任务的混乱度", lowHint: "丝滑默契配合", highHint: "当场拆了总部" },
  // 新增 11 题（补至 40 题）
  { id: "rich-wealth", category: "战力与世界观", text: "角色/家族的财力与壕气程度", lowHint: "穷到吃土", highHint: "随手买下整座城市" },
  { id: "villain-redemption", category: "战力与世界观", text: "反派洗白后让人原谅的程度", lowHint: "罪无可恕", highHint: "比主角还圈粉" },
  { id: "training-pain", category: "战力与世界观", text: "主角修炼/变强过程的吃苦程度", lowHint: "天生满级躺赢", highHint: "差点把自己练没" },
  { id: "teacher-mentor", category: "厨力与好感", text: "适合当老师/前辈的靠谱程度", lowHint: "误人子弟", highHint: "一生追随的人生导师" },
  { id: "cook-skill", category: "厨力与好感", text: "角色做饭的黑暗料理 / 米其林程度", lowHint: "生化武器别尝", highHint: "吃完衣服当场爆裂" },
  { id: "voice-charm", category: "厨力与好感", text: "角色声线/配音的苏感与洗脑程度", lowHint: "听过就忘", highHint: "耳朵当场恋爱" },
  { id: "hairstyle-wild", category: "名场面与吐槽", text: "角色发型的反重力 / 离谱程度", lowHint: "普通路人头", highHint: "发胶用量按吨计" },
  { id: "fashion-sense", category: "名场面与吐槽", text: "角色穿搭的潮人 / 离谱程度", lowHint: "土到掉渣", highHint: "巴黎时装周压轴" },
  { id: "talk-no-jutsu", category: "名场面与吐槽", text: "嘴遁/讲道理说服敌人的威力", lowHint: "没人搭理他", highHint: "三句话劝反派自首" },
  { id: "rewatch-value", category: "剧情与情绪", text: "这部番值得二刷/三刷的耐看度", lowHint: "看一遍就够了", highHint: "每年必重温一遍" },
  { id: "recommend-ease", category: "剧情与情绪", text: "安利给圈外朋友的容易程度", lowHint: "解释半天直接劝退", highHint: "一集入坑全网安利" }
];

const GAME_THEMES_RAW = [
  { id: "game-rage", category: "🎮 游戏玩家", text: "玩某个游戏/关卡时的红温破防程度", lowHint: "心如止水养老", highHint: "差点把键盘砸了" },
  { id: "game-grind", category: "🎮 游戏玩家", text: "游戏里的肝度 / 上班感", lowHint: "每天五分钟收菜", highHint: "通宵刷材料到天亮" },
  { id: "game-boss", category: "🎮 游戏玩家", text: "某个 Boss 或敌人的压迫感", lowHint: "新手村史莱姆", highHint: "见面三秒直接黑屏" },
  { id: "game-gacha", category: "🎮 游戏玩家", text: "抽卡歪掉 / 强化失败的心碎程度", lowHint: "小保底不疼不痒", highHint: "当场卸载退坑" },
  { id: "game-teammate", category: "🎮 游戏玩家", text: "遇到某种队友时的崩溃程度", lowHint: "带飞大神求抱腿", highHint: "对面派来的卧底" },
  { id: "game-time-killer", category: "🎮 游戏玩家", text: "“再来最后一回合”的成瘾程度", lowHint: "随时能关机睡觉", highHint: "抬头已经早上了" },
  { id: "game-tutorial", category: "🎮 游戏玩家", text: "游戏新手上手门槛 / 劝退指数", lowHint: "有手就能玩", highHint: "看十小时攻略才入门" },
  { id: "game-item-worth", category: "🎮 游戏玩家", text: "某件装备/道具在开荒期的珍贵度", lowHint: "商店白送没人要", highHint: "全服抢破头" },
  { id: "game-friendship", category: "🎮 游戏玩家", text: "某个多人游戏“友尽”的危险度", lowHint: "和谐互助一家亲", highHint: "玩完拉黑好友" },
  { id: "game-bgm", category: "🎮 游戏玩家", text: "一首游戏 BGM 响起时的 DNA 动了程度", lowHint: "毫无印象", highHint: "全身起鸡皮疙瘩" }
];

const PARTY_THEMES_RAW = [
  { id: "daily-breakfast", category: "🏠 日常生活", text: "一种早餐的幸福感", lowHint: "只喝凉白开", highHint: "豪华早茶/自助" },
  { id: "daily-animal-cute", category: "🏠 日常生活", text: "某种常见动物的可爱 / 想rua程度", lowHint: "离我远一点", highHint: "萌到走不动路" },
  { id: "daily-fruit", category: "🏠 日常生活", text: "某种水果的甜度 / 解馋程度", lowHint: "酸到五官皱起", highHint: "甜到心坎根本停不下" },
  { id: "daily-drink", category: "🏠 日常生活", text: "大热天喝一口某饮料的爽快度", lowHint: "越喝越渴", highHint: "透心凉当场满血" },
  { id: "daily-chores", category: "🏠 日常生活", text: "某项家务让人想拖延的程度", lowHint: "顺手一分钟搞定", highHint: "宁愿装没看见" },
  { id: "daily-weather", category: "🏠 日常生活", text: "某种天气让人想出门逛逛的程度", lowHint: "锁死被窝不出门", highHint: "立刻出门散步拍照" },
  { id: "daily-snack", category: "🏠 日常生活", text: "某种零食追剧时的上头程度", lowHint: "吃一口就放下了", highHint: "回过神袋子空了" },
  { id: "daily-sleep", category: "🏠 日常生活", text: "某种睡姿/助眠方式的舒服程度", lowHint: "越躺越精神", highHint: "三秒直接断电" },
  { id: "daily-dinner", category: "🏠 日常生活", text: "聚餐时某道菜被抢空的速度", lowHint: "吃到散场没人动", highHint: "刚上桌就剩盘子" },
  { id: "daily-smell", category: "🏠 日常生活", text: "生活中某种气味的好闻 / 治愈程度", lowHint: "立刻捂住鼻子", highHint: "忍不住深吸三大口" }
];

const CAMPUS_THEMES_RAW = [
  { id: "campus-8am", category: "🏫 校园生活", text: "早八闹钟响起时的起床难度", lowHint: "提前自然醒", highHint: "灵魂还在床上躺着" },
  { id: "campus-canteen", category: "🏫 校园生活", text: "学校食堂某道菜的好吃 / 抢手程度", lowHint: "阿姨抖勺都嫌多", highHint: "去晚五分钟就卖光" },
  { id: "campus-exam", category: "🏫 校园生活", text: "某门课程期末复习的头秃程度", lowHint: "裸考也能稳过", highHint: "看书像在看天书" },
  { id: "campus-pe", category: "🏫 校园生活", text: "体育课/体测项目的痛苦程度", lowHint: "轻松摸鱼聊天", highHint: "跑完直接怀疑人生" },
  { id: "campus-group", category: "🏫 校园生活", text: "小组作业里某种分工的累人程度", lowHint: "只需要喊加油", highHint: "一个人扛下整份PPT" },
  { id: "campus-dorm", category: "🏫 校园生活", text: "宿舍里某种行为的让人崩溃程度", lowHint: "完全没影响", highHint: "全寝室集体沉默" },
  { id: "campus-forgot", category: "🏫 校园生活", text: "上学/考试前发现忘带某样东西的慌张度", lowHint: "借一下就没事", highHint: "大脑当场一片空白" },
  { id: "campus-break", category: "🏫 校园生活", text: "课间十分钟做某件事的紧迫程度", lowHint: "慢悠悠还有剩余", highHint: "铃声响了还没跑回座位" },
  { id: "campus-military", category: "🏫 校园生活", text: "军训期间最让人难熬的项目/瞬间", lowHint: "像在原地休息", highHint: "汗珠顺着下巴滴成河" },
  { id: "campus-teacher", category: "🏫 校园生活", text: "课堂上听到某句话的心跳加速程度", lowHint: "毫无波澜继续记笔记", highHint: "低头假装找不到笔" }
];

const LITERATURE_THEMES_RAW = [
  { id: "lit-tragedy", category: "📚 文学名著", text: "某部作品或人物命运的悲剧浓度", lowHint: "轻松喜剧收尾", highHint: "看完缓不过来一周" },
  { id: "lit-charm", category: "📚 文学名著", text: "某个名著人物的人格魅力 / 圈粉程度", lowHint: "平平无奇", highHint: "跨越世纪的顶流" },
  { id: "lit-read-diff", category: "📚 文学名著", text: "一本书的阅读门槛 / 烧脑助眠程度", lowHint: "一口气读完停不下", highHint: "第一页看了十遍" },
  { id: "lit-quote", category: "📚 文学名著", text: "某句名言/诗词的传唱度与熟知度", lowHint: "冷门生僻", highHint: "小学生都会背" },
  { id: "lit-villain", category: "📚 文学名著", text: "某个经典反派的可恨 / 压迫程度", lowHint: "还有点可爱", highHint: "恨得牙痒痒" },
  { id: "lit-love", category: "📚 文学名著", text: "某段经典爱情故事的虐心 / 轰烈程度", lowHint: "平淡相守", highHint: "写进文学史的意难平" },
  { id: "lit-world", category: "📚 文学名著", text: "想穿越进某部名著世界生活的意愿", lowHint: "三天就活不下去", highHint: "立刻办理入住" },
  { id: "lit-plot", category: "📚 文学名著", text: "某个经典桥段的反转与戏剧张力", lowHint: "平铺直叙", highHint: "让人拍案叫绝" },
  { id: "lit-survive", category: "📚 文学名著", text: "把你自己放进某部名著里能活几章", lowHint: "前言都没撑过", highHint: "稳活到大结局" },
  { id: "lit-friendship", category: "📚 文学名著", text: "某个经典搭档/兄弟情谊的铁杆程度", lowHint: "塑料情", highHint: "生死之交典范" }
];

export const ITO_ANIME_THEMES = ANIME_THEMES_RAW.map(t => ({ ...t, pack: "anime" }));
export const ITO_ALL_THEMES = [
  ...ITO_ANIME_THEMES,
  ...GAME_THEMES_RAW.map(t => ({ ...t, pack: "game" })),
  ...PARTY_THEMES_RAW.map(t => ({ ...t, pack: "party" })),
  ...CAMPUS_THEMES_RAW.map(t => ({ ...t, pack: "campus" })),
  ...LITERATURE_THEMES_RAW.map(t => ({ ...t, pack: "literature" }))
];

export function getThemesByPack(pack = "anime") {
  const key = String(pack || "anime").trim().toLowerCase();
  const filtered = ITO_ALL_THEMES.filter(t => t.pack === key);
  return filtered.length > 0 ? filtered : ITO_ANIME_THEMES;
}

export function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[bytes[i] % chars.length];
  return code;
}

export function drawUniqueNumbers(count) {
  const n = Math.max(0, Math.min(100, Number(count) || 0));
  const pool = Array.from({ length: 100 }, (_, i) => i + 1);
  const rand = new Uint32Array(n);
  crypto.getRandomValues(rand);
  for (let i = 0; i < n; i++) {
    const j = i + (rand[i] % (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

export function pickRandomTheme(excludeIds = [], pack = "anime") {
  const blocked = new Set(excludeIds);
  const pool = getThemesByPack(pack);
  const candidates = pool.filter(t => !blocked.has(t.id));
  const list = candidates.length > 0 ? candidates : pool;
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return list[buf[0] % list.length];
}

export function validateClueText(text, hasAnimeChar = false) {
  const trimmed = String(text || "").trim();
  if (!trimmed && !hasAnimeChar) {
    return "请至少输入一条线索或选择一名二次元角色";
  }
  if (trimmed.length > 60) {
    return "线索请控制在 60 字以内";
  }
  if (trimmed) {
    // Reject pure numbers or obvious range spoilers like "50", "大概70", "80左右", "50分"
    if (/^\d{1,3}\s*(分|%|％)?$/.test(trimmed)) {
      return "不能直接报数字哦，请用二次元角色/作品/梗来暗示！";
    }
    if (/(大概|大约|差不多|左右|估计|中间|一半|刚好|正好|就是|我是|我拿|数字)\s*\d{1,3}/.test(trimmed)) {
      return "线索里好像直接透露了数字范围，换个更隐晦的二次元比喻吧！";
    }
    if (/\d{1,3}\s*(左右|上下|以上|以下|出头|多点)/.test(trimmed)) {
      return "不能直接报范围哦，请用二次元角色/名场面来暗示！";
    }
  }
  return null;
}

/**
 * Evaluate cooperative ordering result.
 * @param {Array<{id:number, player_name:string, card_number:number, clue_text:string, anime_char_name?:string, guess_target?:string}>} orderedCards
 * @param {'party'|'classic'} scoring
 * @param {number} currentLives
 * @param {{ useDeviationRank?: boolean, useGuessBonus?: boolean }} options
 */
export function evaluateCoopOrder(orderedCards, scoring = "party", currentLives = 3, options = {}) {
  const count = orderedCards.length;
  let correctSteps = 0;
  let mistakes = 0;
  const stepFlags = orderedCards.map(() => true);

  for (let i = 1; i < count; i++) {
    if (orderedCards[i].card_number >= orderedCards[i - 1].card_number) {
      correctSteps++;
    } else {
      mistakes++;
      stepFlags[i] = false;
    }
  }

  const isPerfect = count >= 2 && mistakes === 0;
  const newLives = scoring === "classic"
    ? (isPerfect ? Math.min(3, currentLives + 1) : Math.max(0, currentLives - mistakes))
    : currentLives;

  const scoreDelta = correctSteps + (isPerfect ? 3 : 0);

  // Find biggest outlier (rank deviation between placed index and true sorted rank)
  const trueSorted = [...orderedCards].sort((a, b) => a.card_number - b.card_number || a.id - b.id);
  const trueRankMap = new Map();
  trueSorted.forEach((c, idx) => trueRankMap.set(c.id, idx));

  let biggestOutlier = null;
  let maxDeviation = 0;
  orderedCards.forEach((c, placedIdx) => {
    const dev = Math.abs(placedIdx - (trueRankMap.get(c.id) ?? placedIdx));
    if (dev > maxDeviation) {
      maxDeviation = dev;
      biggestOutlier = {
        player_name: c.player_name,
        card_number: c.card_number,
        clue_text: c.clue_text || c.anime_char_name || "",
        placed_rank: placedIdx + 1,
        true_rank: (trueRankMap.get(c.id) ?? placedIdx) + 1,
        deviation: dev
      };
    }
  });

  // Find accurate ACG card user award
  let bestAnimeUser = null;
  if (count >= 2) {
    let bestDev = Infinity;
    orderedCards.forEach((c, placedIdx) => {
      if (c.anime_char_name) {
        const dev = Math.abs(placedIdx - (trueRankMap.get(c.id) ?? placedIdx));
        if (dev < bestDev) {
          bestDev = dev;
          bestAnimeUser = {
            player_name: c.player_name,
            anime_char_name: c.anime_char_name,
            deviation: dev
          };
        }
      }
    });
  }

  const useDeviationRank = Boolean(options.useDeviationRank);
  const useGuessBonus = Boolean(options.useGuessBonus);

  // Per-player deviation map & guess bonus evaluation
  const deviationByPlayer = {};
  orderedCards.forEach((c, placedIdx) => {
    const dev = Math.abs(placedIdx - (trueRankMap.get(c.id) ?? placedIdx));
    deviationByPlayer[c.player_name] = dev;
  });

  const failedCardIds = new Set();
  orderedCards.forEach((c, idx) => {
    if (!stepFlags[idx]) failedCardIds.add(String(c.id));
  });

  const guessBonusByPlayer = {};
  const guessResults = [];
  if (useGuessBonus) {
    for (const c of orderedCards) {
      const target = String(c.guess_target || "").trim();
      if (!target) continue;
      let hit = false;
      let label = "";
      if (target === "perfect") {
        hit = isPerfect;
        label = "全员完美升序";
      } else {
        const targetIdx = orderedCards.findIndex(x => String(x.id) === target);
        hit = failedCardIds.has(target);
        label = targetIdx >= 0 ? `第 ${targetIdx + 1} 位翻车` : "指定位置翻车";
      }
      const bonus = hit ? 2 : 0;
      guessBonusByPlayer[c.player_name] = bonus;
      guessResults.push({
        player_name: c.player_name,
        target,
        label,
        hit,
        bonus
      });
    }
  }

  return {
    mode: "coop",
    scoring,
    use_deviation_rank: useDeviationRank,
    use_guess_bonus: useGuessBonus,
    total_cards: count,
    correct_steps: correctSteps,
    mistakes,
    is_perfect: isPerfect,
    new_lives: newLives,
    score_delta: scoreDelta,
    step_flags: stepFlags,
    deviation_by_player: deviationByPlayer,
    guess_bonus_by_player: guessBonusByPlayer,
    guess_results: guessResults,
    ordered_results: orderedCards.map((c, idx) => ({
      id: c.id,
      player_name: c.player_name,
      card_number: c.card_number,
      clue_text: c.clue_text,
      anime_char_name: c.anime_char_name || "",
      anime_char_image: c.anime_char_image || "",
      anime_title: c.anime_title || "",
      is_step_ok: stepFlags[idx],
      placed_rank: idx + 1,
      true_rank: (trueRankMap.get(c.id) ?? idx) + 1,
      deviation: deviationByPlayer[c.player_name] ?? 0
    })),
    awards: {
      biggest_outlier: maxDeviation > 0 ? biggestOutlier : null,
      best_anime_user: bestAnimeUser
    }
  };
}

/**
 * Evaluate pair mode (红线) results.
 */
export function evaluatePairs(cards, acceptedPairs) {
  const cardByPlayer = new Map();
  for (const c of cards) cardByPlayer.set(c.player_name, c);

  const pairedPlayers = new Set();
  const pairResults = [];

  for (const p of acceptedPairs) {
    const a = cardByPlayer.get(p.from_player);
    const b = cardByPlayer.get(p.to_player);
    if (!a || !b) continue;
    pairedPlayers.add(a.player_name);
    pairedPlayers.add(b.player_name);
    const sum = a.card_number + b.card_number;
    const isBust = sum > 100;
    const isPerfect100 = sum === 100;
    pairResults.push({
      pair_id: p.id,
      player_a: a.player_name,
      num_a: a.card_number,
      clue_a: a.clue_text || a.anime_char_name || "",
      image_a: a.anime_char_image || "",
      player_b: b.player_name,
      num_b: b.card_number,
      clue_b: b.clue_text || b.anime_char_name || "",
      image_b: b.anime_char_image || "",
      sum,
      is_bust: isBust,
      is_perfect_100: isPerfect100,
      diff_from_100: isBust ? sum - 100 : 100 - sum,
      score_award: 0
    });
  }

  // Rank valid (<= 100) pairs by closeness to 100
  const valid = pairResults
    .filter(r => !r.is_bust)
    .sort((x, y) => y.sum - x.sum);

  const scoreByPlayer = {};
  let rank = 1;
  for (let i = 0; i < valid.length; i++) {
    const r = valid[i];
    if (i > 0 && r.sum < valid[i - 1].sum) rank = i + 1;
    let pts = 0;
    if (r.is_perfect_100) pts = 5;
    else if (rank === 1) pts = 3;
    else if (rank === 2) pts = 2;
    else if (rank === 3) pts = 1;
    r.score_award = pts;
    r.rank = rank;
    if (pts > 0) {
      scoreByPlayer[r.player_a] = (scoreByPlayer[r.player_a] || 0) + pts;
      scoreByPlayer[r.player_b] = (scoreByPlayer[r.player_b] || 0) + pts;
    }
  }

  pairResults.sort((x, y) => {
    if (x.is_bust !== y.is_bust) return x.is_bust ? 1 : -1;
    if (!x.is_bust) return y.sum - x.sum;
    return x.sum - y.sum;
  });

  const unpaired = cards
    .filter(c => !pairedPlayers.has(c.player_name))
    .map(c => ({
      player_name: c.player_name,
      card_number: c.card_number,
      clue_text: c.clue_text || c.anime_char_name || ""
    }));

  return {
    mode: "pair",
    pairs: pairResults,
    unpaired,
    score_by_player: scoreByPlayer,
    perfect_pairs: pairResults.filter(r => r.is_perfect_100)
  };
}

/**
 * Strip other players' secret card_number before reveal/finished phase.
 */
export function sanitizeCardsForViewer(cards, phase, viewerName) {
  const canRevealAll = phase === "reveal" || phase === "finished";
  return cards.map(c => ({
    id: c.id,
    player_name: c.player_name,
    card_number: canRevealAll || c.player_name === viewerName ? c.card_number : null,
    clue_text: c.clue_text || "",
    anime_char_id: c.anime_char_id || null,
    anime_char_name: c.anime_char_name || "",
    anime_char_image: c.anime_char_image || "",
    anime_title: c.anime_title || "",
    submitted: Boolean(c.submitted_at),
    submitted_at: c.submitted_at || null,
    has_guessed: Boolean(c.guess_target),
    guess_target: canRevealAll || c.player_name === viewerName ? (c.guess_target || "") : ""
  }));
}
