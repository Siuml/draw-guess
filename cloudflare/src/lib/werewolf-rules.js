// Pure werewolf rules helpers (aligned with docs/code_artifact.md)

export const BUILTIN_WORD_BANK = [
  { wolf: "苹果", civilian: "梨", hint: "水果" },
  { wolf: "西瓜", civilian: "哈密瓜", hint: "瓜果" },
  { wolf: "咖啡", civilian: "奶茶", hint: "饮品" },
  { wolf: "可乐", civilian: "雪碧", hint: "汽水" },
  { wolf: "火锅", civilian: "烤肉", hint: "聚餐" },
  { wolf: "饺子", civilian: "包子", hint: "面食" },
  { wolf: "牛奶", civilian: "豆浆", hint: "早餐饮品" },
  { wolf: "篮球", civilian: "排球", hint: "球类运动" },
  { wolf: "吉他", civilian: "尤克里里", hint: "乐器" },
  { wolf: "电影", civilian: "电视剧", hint: "影视作品" },
  { wolf: "高铁", civilian: "飞机", hint: "交通工具" },
  { wolf: "钢笔", civilian: "圆珠笔", hint: "文具" },
  { wolf: "空调", civilian: "风扇", hint: "家电" },
  { wolf: "眼镜", civilian: "隐形眼镜", hint: "视力用品" },
  { wolf: "草莓", civilian: "樱桃", hint: "红色水果" }
];

const TRAD_TO_SIMP = {
  "蘋": "苹", "菓": "果", "麵": "面", "湯": "汤", "飯": "饭", "飲": "饮",
  "電": "电", "視": "视", "劇": "剧", "車": "车", "鐵": "铁", "飛": "飞",
  "機": "机", "鋼": "钢", "筆": "笔", "圓": "圆", "風": "风", "鏡": "镜",
  "體": "体", "籃": "篮", "樂": "乐", "動": "动", "貓": "猫", "魚": "鱼",
  "鳥": "鸟", "龍": "龙", "鳳": "凤", "書": "书", "畫": "画", "學": "学",
  "師": "师", "醫": "医", "藥": "药", "華": "华", "國": "国", "雲": "云",
  "陽": "阳", "陰": "阴", "長": "长", "紅": "红", "藍": "蓝", "綠": "绿",
  "黃": "黄", "點": "点", "餅": "饼", "鹽": "盐", "燒": "烧", "鍋": "锅",
  "熱": "热", "凍": "冻", "開": "开", "關": "关", "進": "进", "門": "门",
  "燈": "灯", "鎖": "锁", "鑰": "钥", "鐘": "钟", "錶": "表", "腦": "脑",
  "網": "网", "線": "线", "氣": "气", "聲": "声", "節": "节", "慶": "庆",
  "場": "场", "館": "馆", "園": "园", "區": "区", "號": "号", "雙": "双",
  "單": "单", "隻": "只", "頭": "头", "條": "条", "張": "张", "個": "个",
  "為": "为", "與": "与", "對": "对", "說": "说", "話": "话", "語": "语",
  "認": "认", "識": "识", "記": "记", "憶": "忆", "變": "变", "買": "买",
  "賣": "卖", "錢": "钱", "銀": "银", "貝": "贝", "寶": "宝", "麗": "丽",
  "愛": "爱", "戀": "恋", "歡": "欢", "興": "兴", "奮": "奋", "傷": "伤",
  "憂": "忧", "鬱": "郁", "驚": "惊", "櫻": "樱", "苺": "莓", "棗": "枣",
  "餃": "饺", "饅": "馒", "乾": "干", "蝦": "虾", "雞": "鸡", "鴨": "鸭",
  "鵝": "鹅", "豬": "猪", "馬": "马", "蔥": "葱", "薑": "姜", "鹹": "咸",
  "醬": "酱"
};

export function normalizeWord(input) {
  const raw = String(input || "").replace(/\s+/g, "").toLowerCase();
  let out = "";
  for (const ch of raw) {
    out += TRAD_TO_SIMP[ch] || ch;
  }
  return out;
}

export function validateRoleConfig(wc, cc, ac, bc) {
  if (!Number.isInteger(wc) || !Number.isInteger(cc) || !Number.isInteger(ac) || !Number.isInteger(bc)) {
    return "身份人数必须为整数";
  }
  if (bc !== 1) return "白板人数固定为 1 人";
  if (cc < 1) return "平民人数至少为 1 人";
  if (wc < 0) return "狼人人数不能为负数";
  if (ac !== 0 && ac !== 1) return "天使人数仅支持 0 或 1 人";
  if (wc === 0 && ac > 0) return "禁用「无狼人 + 有天使」组合，无狼人时天使必须为 0";
  const total = wc + cc + ac + bc;
  if (total < 4) return "总人数至少为 4 人";
  if (wc >= cc + ac) return "阵营不平衡：狼人数必须小于平民数 + 天使数";
  return null;
}

export function generateCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[bytes[i] % chars.length];
  return code;
}

export function parseSpeakOrder(room) {
  try {
    return JSON.parse(room.speak_order_json || "[]");
  } catch {
    return [];
  }
}

export function buildSpeakOrderFromPlayers(players) {
  const shuffled = players.map(p => p.name).sort(() => Math.random() - 0.5);
  const firstBlank = shuffled.findIndex(n => players.find(p => p.name === n)?.role === "blank");
  const firstNonBlank = shuffled.findIndex(n => players.find(p => p.name === n)?.role !== "blank");
  if (firstBlank === 0 && firstNonBlank > 0) {
    [shuffled[0], shuffled[firstNonBlank]] = [shuffled[firstNonBlank], shuffled[0]];
  }
  return shuffled;
}

export function firstAliveInOrder(order, players) {
  const alive = new Set(players.filter(p => p.alive).map(p => p.name));
  return order.find(n => alive.has(n)) || players.find(p => p.alive)?.name || "";
}

/**
 * Pure win-condition evaluator matching docs/code_artifact.md §8.
 * Returns { action: "finished", winner } | { action: "endgame" } | null
 */
export function evaluateWinCondition(room, players) {
  const alive = players.filter(p => p.alive);
  const aliveW = alive.filter(p => p.role === "wolf");
  const aliveCA = alive.filter(p => p.role === "civilian" || p.role === "angel");
  const aliveB = alive.filter(p => p.role === "blank");

  // Priority 1: alive <= N (4-6 players: 2; 7+: 3) and blank alive -> blank wins
  const winThreshold = players.length >= 7 ? 3 : 2;
  if (alive.length <= winThreshold && aliveB.length > 0) {
    return { action: "finished", winner: "blank" };
  }
  // Priority 3: alive wolves >= alive civilian+angel -> wolf wins
  if (aliveW.length > 0 && aliveW.length >= aliveCA.length) {
    return { action: "finished", winner: "wolf" };
  }
  // Priority 4: all wolves and blank dead and at least 1 civilian/angel alive -> civilian wins
  if (aliveW.length === 0 && aliveB.length === 0 && aliveCA.length > 0) {
    return { action: "finished", winner: "civilian" };
  }
  // Endgame trigger: all wolves dead + angel alive + blank alive (in wolf+angel rooms)
  if (
    aliveW.length === 0 &&
    room.wolf_count > 0 &&
    room.angel_count > 0 &&
    alive.some(p => p.role === "angel") &&
    aliveB.length > 0
  ) {
    if (room.phase !== "endgame") {
      return { action: "endgame" };
    }
  }
  return null;
}
