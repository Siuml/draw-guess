// Built-in vector Q-Chibi avatar library (incl. trending meme characters) with custom color & dynamic moods
// Moods: 'idle' | 'thinking' | 'ready' | 'nervous' | 'excited' | 'shocked' | 'sad'
window.ITO_AVATARS = [
  // 萌宠常见动物 Q 版
  { id: "cat",      name: "小黑猫",   body: "#2f3640", inner: "#ffd6e0", cheek: "#ff9ebb", ear: "point" },
  { id: "fox",      name: "小橘狐",   body: "#e67e22", inner: "#fff3e0", cheek: "#ff9e7d", ear: "fox" },
  { id: "bear",     name: "棕熊团",   body: "#8d6346", inner: "#f5e6d3", cheek: "#f4a4a4", ear: "round" },
  { id: "bunny",    name: "白兔酱",   body: "#f4f1ea", inner: "#ffc4d6", cheek: "#ff9ebb", ear: "bunny" },
  { id: "shiba",    name: "柴犬君",   body: "#d99b43", inner: "#fff7e4", cheek: "#ff9e80", ear: "point" },
  { id: "penguin",  name: "企鹅仔",   body: "#2b4560", inner: "#f0f4f8", cheek: "#ffadad", ear: "none" },
  { id: "panda",    name: "熊猫宝",   body: "#f7f7f5", inner: "#2b2d30", cheek: "#ffb3c1", ear: "panda" },
  { id: "frog",     name: "小青蛙",   body: "#52a367", inner: "#d7f0dc", cheek: "#ff9ea8", ear: "frog" },
  { id: "duck",     name: "鸭子",     body: "#f4f1ea", inner: "#e4dfd2", cheek: "#ffadad", ear: "duck" },
  { id: "pig",      name: "小粉猪",   body: "#f7b2c4", inner: "#ffe3ec", cheek: "#ff8fab", ear: "pig" },
  { id: "tiger",    name: "小老虎",   body: "#e88b2e", inner: "#fff3d6", cheek: "#ff9e80", ear: "tiger" },
  { id: "koala",    name: "考拉君",   body: "#8b98a6", inner: "#eef2f6", cheek: "#f7a8b8", ear: "koala" },
  { id: "owl",      name: "猫头鹰",   body: "#7e5e46", inner: "#f2e7d5", cheek: "#f2a68d", ear: "owl" },
  { id: "deer",     name: "梅花鹿",   body: "#c68b59", inner: "#f7e8d4", cheek: "#f4a4a4", ear: "deer" },
  // 趣味动物 Q 版
  { id: "capybara", name: "卡皮巴拉", body: "#b58b63", inner: "#8c623e", cheek: "#e9a59d", ear: "capy" },
  { id: "loopy",    name: "粉海狸",   body: "#f39bb5", inner: "#ffe3ec", cheek: "#ff6b93", ear: "loopy" }
];

window.ITO_AVATAR_COLORS = [
  { hex: "",        label: "原色" },
  { hex: "#f7d046", label: "奶黄" },
  { hex: "#f39bb5", label: "露比粉" },
  { hex: "#52b788", label: "薄荷绿" },
  { hex: "#5aa9e6", label: "天空蓝" },
  { hex: "#f28444", label: "橘子橙" },
  { hex: "#a78bfa", label: "香芋紫" },
  { hex: "#e5484d", label: "绯红" },
  { hex: "#333942", label: "煤球黑" },
  { hex: "#f4f1ea", label: "牛奶白" }
];

function isDarkHex(hex) {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ""));
  if (!m) return false;
  const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 120;
}

window.renderChibiSvg = function renderChibiSvg(avatarId, mood = "idle", customColor = "") {
  const cfg = window.ITO_AVATARS.find(a => a.id === avatarId) || window.ITO_AVATARS[0];
  const body = /^#[0-9a-fA-F]{6}$/.test(String(customColor || "")) ? customColor : cfg.body;
  const darkFace = isDarkHex(body);
  const ink = darkFace ? "#f4f6f8" : "#1f2b26";
  const stroke = "#1f2b26";

  // Ears & iconic top accessories
  let ears = "";
  if (cfg.ear === "point") {
    ears = `
      <polygon points="18,34 10,8 34,20" fill="${body}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="20,28 15,15 29,22" fill="${cfg.inner}"/>
      <polygon points="62,34 70,8 46,20" fill="${body}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="60,28 65,15 51,22" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "fox") {
    ears = `
      <polygon points="16,36 6,6 35,19" fill="${body}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="18,28 12,14 29,22" fill="${cfg.inner}"/>
      <polygon points="64,36 74,6 45,19" fill="${body}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="62,28 68,14 51,22" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "round") {
    ears = `
      <circle cx="18" cy="20" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="18" cy="20" r="5" fill="${cfg.inner}"/>
      <circle cx="62" cy="20" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="62" cy="20" r="5" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "panda") {
    ears = `
      <circle cx="18" cy="19" r="10" fill="#2b2d30" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="62" cy="19" r="10" fill="#2b2d30" stroke="${stroke}" stroke-width="2.5"/>`;
  } else if (cfg.ear === "bunny") {
    ears = `
      <ellipse cx="26" cy="15" rx="7" ry="15" transform="rotate(-10 26 15)" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      <ellipse cx="26" cy="16" rx="3.5" ry="9" transform="rotate(-10 26 16)" fill="${cfg.inner}"/>
      <ellipse cx="54" cy="15" rx="7" ry="15" transform="rotate(10 54 15)" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      <ellipse cx="54" cy="16" rx="3.5" ry="9" transform="rotate(10 54 16)" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "frog") {
    ears = `
      <circle cx="22" cy="21" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="58" cy="21" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>`;
  } else if (cfg.ear === "duck") {
    ears = `
      <path d="M36 22 Q33 10 40 16 Q46 8 47 22" fill="${body}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (cfg.ear === "pig") {
    ears = `
      <polygon points="16,32 10,12 31,21" fill="${body}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round"/>
      <polygon points="18,27 14,16 27,22" fill="#f28ca8"/>
      <polygon points="64,32 70,12 49,21" fill="${body}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round"/>
      <polygon points="62,27 66,16 53,22" fill="#f28ca8"/>`;
  } else if (cfg.ear === "tiger") {
    ears = `
      <circle cx="18" cy="21" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="18" cy="21" r="5" fill="${cfg.inner}"/>
      <circle cx="62" cy="21" r="10" fill="${body}" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="62" cy="21" r="5" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "koala") {
    ears = `
      <circle cx="13" cy="25" r="13" fill="${body}" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="13" cy="25" r="7" fill="${cfg.inner}"/>
      <circle cx="67" cy="25" r="13" fill="${body}" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="67" cy="25" r="7" fill="${cfg.inner}"/>`;
  } else if (cfg.ear === "owl") {
    ears = `
      <polygon points="17,29 14,11 31,22" fill="${body}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="63,29 66,11 49,22" fill="${body}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>`;
  } else if (cfg.ear === "deer") {
    ears = `
      <path d="M27 22 L22 6 M24 14 L17 11 M25 14 L30 10" fill="none" stroke="#6d4c33" stroke-width="3" stroke-linecap="round"/>
      <path d="M53 22 L58 6 M56 14 L63 11 M55 14 L50 10" fill="none" stroke="#6d4c33" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="16" cy="25" rx="8" ry="5" transform="rotate(-22 16 25)" fill="${body}" stroke="${stroke}" stroke-width="2.2"/>
      <ellipse cx="64" cy="25" rx="8" ry="5" transform="rotate(22 64 25)" fill="${body}" stroke="${stroke}" stroke-width="2.2"/>`;
  } else if (cfg.ear === "capy") {
    // 卡皮巴拉：小圆耳 + 头顶小橘子！
    ears = `
      <ellipse cx="16" cy="25" rx="7" ry="6" fill="${cfg.inner}" stroke="${stroke}" stroke-width="2.3"/>
      <ellipse cx="64" cy="25" rx="7" ry="6" fill="${cfg.inner}" stroke="${stroke}" stroke-width="2.3"/>
      <circle cx="40" cy="14" r="8" fill="#f39c12" stroke="${stroke}" stroke-width="2"/>
      <path d="M40 6 Q46 1 48 7 Q43 9 40 6 Z" fill="#4caf50" stroke="${stroke}" stroke-width="1.2"/>`;
  } else if (cfg.ear === "loopy") {
    // 粉海狸：小圆耳 + 招牌呆毛！
    ears = `
      <circle cx="17" cy="24" r="7" fill="${body}" stroke="${stroke}" stroke-width="2.3"/>
      <circle cx="63" cy="24" r="7" fill="${body}" stroke="${stroke}" stroke-width="2.3"/>
      <path d="M36 22 Q40 4 44 22" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round"/>`;
  }

  // Face patch
  let patch = "";
  if (cfg.id === "panda") {
    patch = `
      <ellipse cx="29" cy="44" rx="7.5" ry="6" transform="rotate(-14 29 44)" fill="#2b2d30"/>
      <ellipse cx="51" cy="44" rx="7.5" ry="6" transform="rotate(14 51 44)" fill="#2b2d30"/>`;
  } else if (cfg.id === "shiba" || cfg.id === "fox" || cfg.id === "deer") {
    patch = `<ellipse cx="40" cy="54" rx="18" ry="11" fill="${cfg.inner}"/>`;
  } else if (cfg.id === "duck") {
    patch = `<ellipse cx="40" cy="52" rx="12" ry="7" fill="#f39c12" stroke="${stroke}" stroke-width="1.8"/>`;
  } else if (cfg.id === "pig") {
    patch = `<ellipse cx="40" cy="53" rx="11" ry="8" fill="#f28ca8" stroke="${stroke}" stroke-width="1.8"/>
             <circle cx="36" cy="53" r="1.9" fill="${stroke}"/><circle cx="44" cy="53" r="1.9" fill="${stroke}"/>`;
  } else if (cfg.id === "tiger") {
    patch = `<ellipse cx="40" cy="55" rx="17" ry="10" fill="${cfg.inner}"/>
             <line x1="31" y1="29" x2="49" y2="29" stroke="#2f2520" stroke-width="2.5" stroke-linecap="round"/>
             <line x1="34" y1="34" x2="46" y2="34" stroke="#2f2520" stroke-width="2.5" stroke-linecap="round"/>
             <line x1="40" y1="26" x2="40" y2="37" stroke="#2f2520" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (cfg.id === "koala") {
    patch = `<ellipse cx="40" cy="50" rx="6.5" ry="9" fill="#2f3640"/>`;
  } else if (cfg.id === "owl") {
    patch = `<circle cx="29" cy="44" r="10" fill="${cfg.inner}" stroke="${stroke}" stroke-width="1.5"/>
             <circle cx="51" cy="44" r="10" fill="${cfg.inner}" stroke="${stroke}" stroke-width="1.5"/>
             <polygon points="36,48 44,48 40,56" fill="#f0932b" stroke="${stroke}" stroke-width="1.3"/>`;
  } else if (cfg.id === "penguin") {
    patch = `<ellipse cx="40" cy="48" rx="20" ry="18" fill="${cfg.inner}"/>`;
  } else if (cfg.id === "capybara") {
    patch = `<ellipse cx="40" cy="52" rx="13" ry="10" fill="${cfg.inner}" stroke="${stroke}" stroke-width="1.6"/>
             <circle cx="36" cy="49" r="1.7" fill="${stroke}"/><circle cx="44" cy="49" r="1.7" fill="${stroke}"/>`;
  }

  // Special teeth for loopy
  const teeth = cfg.id === "loopy" && mood !== "shocked"
    ? `<rect x="37" y="54" width="6" height="5" rx="1" fill="#fff" stroke="${stroke}" stroke-width="1.3"/>`
    : "";

  const eyeColor = cfg.id === "panda" ? "#fff" : (cfg.id === "penguin" ? "#1f2b26" : ink);
  const mouthColor = cfg.id === "penguin" ? "#e67e22" : (darkFace ? "#f4f6f8" : "#1f2b26");

  let eyes = "";
  let mouth = "";
  let fx = "";

  switch (mood) {
    case "excited":
      eyes = `
        <path d="M24 44 L29 38 L34 44 L29 50 Z" fill="#f2b705" stroke="${stroke}" stroke-width="1.2"/>
        <path d="M46 44 L51 38 L56 44 L51 50 Z" fill="#f2b705" stroke="${stroke}" stroke-width="1.2"/>`;
      mouth = `<path d="M33 53 Q40 62 47 53 Z" fill="#e85d75" stroke="${stroke}" stroke-width="1.5"/>`;
      fx = `<path d="M67 16 L69 21 L74 23 L69 25 L67 30 L65 25 L60 23 L65 21 Z" fill="#f2b705"/>`;
      break;
    case "ready":
      eyes = `
        <path d="M24 45 Q29 39 34 45" fill="none" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M46 45 Q51 39 56 45" fill="none" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round"/>`;
      mouth = `<path d="M34 52 Q40 58 46 52" fill="none" stroke="${mouthColor}" stroke-width="2.3" stroke-linecap="round"/>`;
      break;
    case "thinking":
      eyes = `
        <line x1="25" y1="44" x2="33" y2="44" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="51" cy="43" r="3.2" fill="${eyeColor}"/>`;
      mouth = `<circle cx="42" cy="54" r="2.2" fill="none" stroke="${mouthColor}" stroke-width="2"/>`;
      fx = `<circle cx="67" cy="20" r="2.2" fill="#1b7f79"/><circle cx="73" cy="14" r="2.8" fill="#1b7f79"/>`;
      break;
    case "nervous":
      eyes = `
        <circle cx="29" cy="44" r="2.8" fill="${eyeColor}"/>
        <circle cx="51" cy="44" r="2.8" fill="${eyeColor}"/>`;
      mouth = `<path d="M34 54 Q37 51 40 54 T46 54" fill="none" stroke="${mouthColor}" stroke-width="2.1" stroke-linecap="round"/>`;
      fx = `<path d="M64 31 Q69 39 64 42 Q59 39 64 31 Z" fill="#5ec4e8" stroke="${stroke}" stroke-width="1"/>`;
      break;
    case "shocked":
      eyes = `
        <path d="M25 40 L33 44 L25 48" fill="none" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M55 40 L47 44 L55 48" fill="none" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      mouth = `<ellipse cx="40" cy="55" rx="4" ry="5" fill="#e85d75" stroke="${stroke}" stroke-width="1.5"/>`;
      fx = `<text x="65" y="26" font-size="16" font-weight="900" fill="#c93b45">!</text>`;
      break;
    case "sad":
      eyes = `
        <path d="M25 42 L33 46" stroke="${eyeColor}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M55 42 L47 46" stroke="${eyeColor}" stroke-width="2.6" stroke-linecap="round"/>`;
      mouth = `<path d="M34 56 Q40 51 46 56" fill="none" stroke="${mouthColor}" stroke-width="2.2" stroke-linecap="round"/>`;
      fx = `<path d="M25 50 Q22 57 25 60 Q28 57 25 50 Z" fill="#5ec4e8"/>`;
      break;
    default: // idle
      eyes = cfg.id === "capybara"
        ? `
          <line x1="23" y1="41" x2="33" y2="41" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round"/>
          <line x1="47" y1="41" x2="57" y2="41" stroke="${eyeColor}" stroke-width="2.8" stroke-linecap="round"/>`
        : `
          <circle cx="29" cy="44" r="3.4" fill="${eyeColor}"/>
          <circle cx="51" cy="44" r="3.4" fill="${eyeColor}"/>
          <circle cx="30" cy="42.8" r="1.1" fill="${cfg.id === 'panda' ? '#2b2d30' : '#fff'}"/>
          <circle cx="52" cy="42.8" r="1.1" fill="${cfg.id === 'panda' ? '#2b2d30' : '#fff'}"/>`;
      mouth = cfg.id === "penguin"
        ? `<polygon points="36,51 44,51 40,56" fill="#f0932b" stroke="${stroke}" stroke-width="1.2"/>`
        : `<path d="M35 53 Q40 57 45 53" fill="none" stroke="${mouthColor}" stroke-width="2.2" stroke-linecap="round"/>`;
      break;
  }

  return `
    <svg class="chibi-svg mood-${mood}" viewBox="0 0 80 76" xmlns="http://www.w3.org/2000/svg" aria-label="${cfg.name}">
      ${ears}
      <ellipse cx="40" cy="46" rx="28" ry="24" fill="${body}" stroke="${stroke}" stroke-width="2.5"/>
      ${patch}
      <ellipse cx="21" cy="50" rx="5.2" ry="3.2" fill="${cfg.cheek}" opacity="0.72"/>
      <ellipse cx="59" cy="50" rx="5.2" ry="3.2" fill="${cfg.cheek}" opacity="0.72"/>
      ${eyes}
      ${teeth}
      ${mouth}
      ${fx}
    </svg>
  `;
};
