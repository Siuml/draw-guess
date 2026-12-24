(() => {
  const SESSION_KEY = "ito_anime_session_v1";
  const USE_3D_KEY = "ito_use_3d_v1";
  const POLL_MS = 1800;

  let savedUse3D = true;
  try {
    const raw3d = localStorage.getItem(USE_3D_KEY);
    if (raw3d === "0") savedUse3D = false;
  } catch {}

  const state = {
    code: "",
    name: "",
    avatarId: "cat",
    avatarColor: "",
    use3D: savedUse3D,
    data: null,
    pollTimer: null,
    timerTick: null,
    secretMasked: false,
    selectedChar: null, // { id, name, name_cn, name_jp, image, anime }
    animeLoaded: false,
    lastRevealKey: "",
    revealProgress: 0,
    revealTimer: null,
    dragCardId: null
  };

  function getAvatarList() {
    return Array.isArray(window.ITO_AVATARS) ? window.ITO_AVATARS : [{ id: "cat", name: "小黑猫" }];
  }

  function getColorList() {
    return Array.isArray(window.ITO_AVATAR_COLORS) ? window.ITO_AVATAR_COLORS : [{ hex: "", label: "原色" }];
  }

  function renderAvatarSvg(avatarId, mood = "idle", customColor = "") {
    return typeof window.renderChibiSvg === "function" ? window.renderChibiSvg(avatarId, mood, customColor) : "";
  }

  function renderAvatarPicker(containerId, selectedId, selectedColor, onPick) {
    const el = $(containerId);
    if (!el) return;
    el.innerHTML = "";
    for (const av of getAvatarList()) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "avatar-option" + (selectedId === av.id ? " selected" : "");
      const badge = av.tag ? `<span class="meme-badge">${esc(av.tag)}</span>` : "";
      const colorToUse = selectedId === av.id ? selectedColor : "";
      btn.innerHTML = `${badge}${renderAvatarSvg(av.id, selectedId === av.id ? "excited" : "idle", colorToUse)}<span>${esc(av.name)}</span>`;
      btn.addEventListener("click", () => onPick(av));
      el.appendChild(btn);
    }
  }

  function renderColorSwatches(containerId, selectedColor, onPickColor) {
    const el = $(containerId);
    if (!el) return;
    el.innerHTML = "";
    for (const sw of getColorList()) {
      const btn = document.createElement("button");
      btn.type = "button";
      const isSelected = (selectedColor || "") === sw.hex;
      btn.className = "color-swatch" + (sw.hex === "" ? " is-default" : "") + (isSelected ? " selected" : "");
      btn.title = sw.label;
      if (sw.hex) btn.style.backgroundColor = sw.hex;
      btn.addEventListener("click", () => onPickColor(sw.hex));
      el.appendChild(btn);
    }
  }

  const $ = (id) => document.getElementById(id);

  function saveSession(code, name) {
    state.code = code;
    state.name = name;
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ code, name }));
    } catch {}
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (obj?.code && obj?.name) return obj;
    } catch {}
    return null;
  }

  function clearSession() {
    state.code = "";
    state.name = "";
    state.data = null;
    stopPolling();
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  function toast(text, ms = 2400) {
    const el = $("room-msg");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("hidden");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add("hidden"), ms);
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options
    });
    const json = await res.json().catch(() => ({ ok: false, message: "响应解析失败" }));
    if (!res.ok || json.ok === false) {
      throw new Error(json.message || `请求失败 (${res.status})`);
    }
    return json;
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatCharLabel(ch) {
    if (ch.name_cn) return ch.name_cn;
    return ch.name_jp ? `${ch.name_jp} (${ch.name})` : ch.name;
  }

  function switchView(view) {
    $("view-lobby").classList.toggle("hidden", view !== "lobby");
    $("view-room").classList.toggle("hidden", view !== "room");
  }

  function startPolling() {
    stopPolling();
    state.pollTimer = setInterval(fetchState, POLL_MS);
    state.timerTick = setInterval(updateTimerUI, 1000);
  }

  function stopPolling() {
    if (state.pollTimer) clearInterval(state.pollTimer);
    if (state.timerTick) clearInterval(state.timerTick);
    state.pollTimer = null;
    state.timerTick = null;
  }

  async function fetchState() {
    if (!state.code || !state.name) return;
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/state?name=${encodeURIComponent(state.name)}`);
      state.data = data;
      renderRoom();
    } catch (e) {
      if (String(e.message).includes("房间不存在")) {
        clearSession();
        switchView("lobby");
      }
    }
  }

  function updateTimerUI() {
    const room = state.data?.room;
    const el = $("phase-timer");
    if (!room || !room.phase_started_at || !room.phase_duration) {
      el.classList.add("hidden");
      return;
    }
    const endMs = Date.parse(room.phase_started_at) + room.phase_duration * 1000;
    const rem = Math.max(0, Math.ceil((endMs - Date.now()) / 1000));
    el.textContent = `⏱ ${rem}s`;
    el.classList.remove("hidden");
    if (rem === 0 && !updateTimerUI._syncing) {
      updateTimerUI._syncing = true;
      fetchState().finally(() => { updateTimerUI._syncing = false; });
    }
  }

  async function loadAnimeLibrary(keyword = "") {
    const grid = $("anime-grid");
    grid.innerHTML = `<div class="hint" style="grid-column:1/-1;text-align:center;padding:12px;">加载角色库中…</div>`;
    try {
      const q = keyword.trim()
        ? `/api/anime/library?count=24&keyword=${encodeURIComponent(keyword.trim())}`
        : `/api/anime/library?count=18`;
      const res = await api(q);
      const items = res.items || [];
      if (items.length === 0) {
        if (keyword.trim() && $("add-char-name") && !$("add-char-name").value.trim()) {
          $("add-char-name").value = keyword.trim();
        }
        grid.innerHTML = `<div class="hint" style="grid-column:1/-1;text-align:center;padding:12px;">没找到「${esc(keyword.trim())}」，可以在下方直接点 <strong>➕ 添加并选中</strong> 写入数据库！</div>`;
        return;
      }
      grid.innerHTML = "";
      for (const ch of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "anime-card" + (state.selectedChar?.id === ch.id ? " selected" : "");
        const displayName = ch.name_cn || ch.name_jp || ch.name;
        const avatarHtml = ch.image
          ? `<img src="${esc(ch.image)}" alt="${esc(displayName)}" loading="lazy" />`
          : `<div class="anime-card-placeholder">${esc(displayName.slice(0, 1))}</div>`;
        btn.innerHTML = `
          ${avatarHtml}
          <div class="anime-card-meta">
            <div class="anime-card-name" title="${esc(formatCharLabel(ch))}">${esc(displayName)}</div>
            <div class="anime-card-src" title="${esc(ch.anime || "")}">${esc(ch.anime || "")}</div>
          </div>
        `;
        btn.addEventListener("click", () => selectAnimeChar(ch));
        grid.appendChild(btn);
      }
    } catch {
      grid.innerHTML = `<div class="hint" style="grid-column:1/-1;text-align:center;padding:12px;">角色库暂时不可用，可直接输入文字线索。</div>`;
    }
  }

  function selectAnimeChar(ch) {
    state.selectedChar = ch;
    const imgEl = $("selected-char-img");
    if (ch.image) {
      imgEl.src = ch.image;
      imgEl.style.display = "block";
    } else {
      imgEl.removeAttribute("src");
      imgEl.style.display = "none";
    }
    $("selected-char-name").textContent = formatCharLabel(ch);
    $("selected-char-anime").textContent = ch.anime || "自定义入库角色";
    $("selected-char-preview").classList.remove("hidden");
    $("anime-grid").querySelectorAll(".anime-card").forEach(el => el.classList.remove("selected"));
  }

  function clearSelectedChar() {
    state.selectedChar = null;
    $("selected-char-preview").classList.add("hidden");
    $("anime-grid").querySelectorAll(".anime-card").forEach(el => el.classList.remove("selected"));
  }

  function isHost() {
    return state.data?.room?.host_name === state.name;
  }

  function getMyCard() {
    return (state.data?.cards || []).find(c => c.player_name === state.name) || null;
  }

  function phaseLabel(phase) {
    return {
      waiting: "等待开局",
      submitting: "提交线索",
      ordering: "讨论排序",
      pairing: "牵红线中",
      reveal: "翻牌揭晓",
      finished: "本局结束"
    }[phase] || phase;
  }

  function renderRoom() {
    const data = state.data;
    if (!data) return;
    const { room, players } = data;
    switchView("room");

    // Top bar
    $("room-name-display").textContent = room.name || "房间";
    $("room-code-display").textContent = room.code;
    $("room-mode-tag").textContent = room.mode === "pair" ? "💗 红线配对" : "🧵 蛛丝合作";
    $("room-phase-tag").textContent = phaseLabel(room.phase);
    $("room-round-display").textContent = `第 ${room.round_num} / ${room.max_rounds} 局`;
    $("me-name-display").textContent = state.name + (isHost() ? " 👑" : "");

    const livesEl = $("room-lives-display");
    if (room.mode === "coop" && room.scoring === "classic") {
      livesEl.textContent = "生命：" + "❤️".repeat(Math.max(0, room.lives)) + "🖤".repeat(Math.max(0, 3 - room.lives));
      livesEl.classList.remove("hidden");
    } else {
      livesEl.classList.add("hidden");
    }

    // Show/hide panels
    ["waiting", "submitting", "ordering", "pairing", "reveal", "finished"].forEach(p => {
      $(`panel-${p}`).classList.toggle("hidden", room.phase !== p);
    });

    // Theme banner
    const showTheme = room.theme && ["submitting", "ordering", "pairing", "reveal"].includes(room.phase);
    $("theme-banner").classList.toggle("hidden", !showTheme);
    if (showTheme) {
      $("theme-category").textContent = room.theme.category || "二次元主题";
      $("theme-text").textContent = room.theme.text;
      $("theme-low-hint").textContent = room.theme.lowHint || "最低";
      $("theme-high-hint").textContent = room.theme.highHint || "最高";
      updateTimerUI();
    }

    if (room.phase === "waiting") renderWaiting(room, players);
    if (room.phase === "submitting") renderSubmitting(room, data.cards);
    if (room.phase === "ordering") renderOrdering(room, data.cards);
    if (room.phase === "pairing") renderPairing(room, data.cards, data.pairs);
    if (room.phase === "reveal") renderReveal(room, players);
    if (room.phase === "finished") renderFinished(room, players);

    renderRoundtable(room, players, data.cards || [], data.pairs || []);
  }

  function computePlayerMoodAndBubble(p, room, cards, pairs) {
    const card = cards.find(c => c.player_name === p.name);
    if (room.phase === "waiting") {
      return { mood: p.is_host ? "ready" : "idle", bubble: p.is_host ? "房主准备中" : "已入座" };
    }
    if (room.phase === "submitting") {
      return card?.submitted
        ? { mood: "ready", bubble: "已交卷 ✓" }
        : { mood: "thinking", bubble: "思考中…" };
    }
    if (room.phase === "ordering") {
      if (room.use_guess_bonus && card?.has_guessed) {
        return { mood: "ready", bubble: "已押注!" };
      }
      return { mood: "nervous", bubble: "讨论排序中" };
    }
    if (room.phase === "pairing") {
      const locked = pairs.some(pr => pr.status === "accepted" && (pr.from_player === p.name || pr.to_player === p.name));
      return locked
        ? { mood: "excited", bubble: "已牵红线!" }
        : { mood: "nervous", bubble: "寻觅搭档…" };
    }
    if (room.phase === "reveal" || room.phase === "finished") {
      const summary = room.last_summary;
      if (summary?.mode === "coop") {
        if (summary.is_perfect) return { mood: "excited", bubble: "完美升序!" };
        const outlier = summary.awards?.biggest_outlier;
        if (outlier && outlier.player_name === p.name) return { mood: "shocked", bubble: `偏差${outlier.deviation}位!` };
        const gr = (summary.guess_results || []).find(g => g.player_name === p.name);
        if (gr?.hit) return { mood: "excited", bubble: "竞猜命中!" };
        const item = (summary.ordered_results || []).find(x => x.player_name === p.name);
        if (item && !item.is_step_ok) return { mood: "shocked", bubble: "翻车啦!" };
        return { mood: "ready", bubble: `${p.score} 分` };
      }
      if (summary?.mode === "pair") {
        const hit100 = (summary.perfect_pairs || []).some(pr => pr.player_a === p.name || pr.player_b === p.name);
        if (hit100) return { mood: "excited", bubble: "天选100!" };
        const bust = (summary.pairs || []).some(pr => pr.is_bust && (pr.player_a === p.name || pr.player_b === p.name));
        if (bust) return { mood: "shocked", bubble: "爆牌啦!" };
        const alone = (summary.unpaired || []).some(u => u.player_name === p.name);
        if (alone) return { mood: "sad", bubble: "落单了…" };
        return { mood: "ready", bubble: `${p.score} 分` };
      }
    }
    return { mood: "idle", bubble: "在线" };
  }

  function renderRoundtable(room, players, cards, pairs) {
    const host3d = $("roundtable-3d-host");
    const stage2d = $("roundtable-2d-stage");
    const modeBadge = $("stage-mode-badge");
    const hintText = $("stage-hint-text");
    const toggleBtn = $("btn-toggle-3d");

    const isPodiumPhase = room.phase === "reveal" || room.phase === "finished";
    const api3d = window.ItoScene3D;
    const can3D = state.use3D && api3d && api3d.isSupported();

    if (toggleBtn) {
      if (api3d && !api3d.isSupported()) {
        toggleBtn.textContent = "不支持 3D";
        toggleBtn.disabled = true;
      } else {
        toggleBtn.disabled = false;
        toggleBtn.textContent = state.use3D ? "切换 2D" : "切换 3D";
      }
    }

    if (can3D && host3d && api3d.mount(host3d)) {
      host3d.classList.remove("hidden");
      if (stage2d) stage2d.classList.add("hidden");
      if (modeBadge) modeBadge.textContent = isPodiumPhase ? "3D PODIUM · 颁奖台" : "3D TAVERN · 酒馆长桌";
      if (hintText) hintText.textContent = `拖拽旋转视角 · 滚轮缩放 · ${room.phase === "submitting" ? `已提交 ${room.submitted_count}/${room.total_players}` : `${players.length} 人在线`}`;

      if (isPodiumPhase) {
        const sorted = [...players].sort((a, b) => b.score - a.score || (a.total_deviation || 0) - (b.total_deviation || 0));
        const summary = room.last_summary;
        const celebrate = !!(summary?.is_perfect || (summary?.perfect_pairs || []).length > 0);
        const podiumPlayers = sorted.slice(0, 3).map((p, idx) => ({
          name: p.name,
          avatar_id: p.avatar_id || "cat",
          avatar_color: p.avatar_color || "",
          is_host: !!p.is_host,
          is_me: p.name === state.name,
          mood: idx === 0 ? "excited" : (idx === 1 ? "ready" : "idle"),
          bubble: `#${idx + 1} · ${p.score}分`
        }));
        api3d.update({ mode: "podium", players: podiumPlayers, celebrate });
      } else {
        const tablePlayers = players.map((p) => {
          const { mood, bubble } = computePlayerMoodAndBubble(p, room, cards, pairs);
          return {
            name: p.name,
            avatar_id: p.avatar_id || "cat",
            avatar_color: p.avatar_color || "",
            is_host: !!p.is_host,
            is_me: p.name === state.name,
            mood,
            bubble
          };
        });
        api3d.update({ mode: "table", players: tablePlayers, celebrate: false });
      }
      return;
    }

    // Fallback or user-selected 2D SVG roundtable
    if (api3d) api3d.dispose();
    if (host3d) host3d.classList.add("hidden");
    if (stage2d) stage2d.classList.remove("hidden");
    if (modeBadge) modeBadge.textContent = "2D STAGE";
    if (hintText) hintText.textContent = "经典 2D 围桌视图";

    const badgeEl = $("roundtable-center-badge");
    const textEl = $("roundtable-center-text");
    const subEl = $("roundtable-center-sub");
    const seatsEl = $("roundtable-seats");
    if (!seatsEl) return;

    badgeEl.textContent = `ROUND ${room.round_num}/${room.max_rounds} · ${room.phase.toUpperCase()}`;
    textEl.textContent = room.theme ? room.theme.text : "等待房主开局…";
    if (room.phase === "submitting") {
      subEl.textContent = `已提交 ${room.submitted_count} / ${room.total_players}`;
    } else {
      subEl.textContent = `${players.length} 人围桌在线`;
    }

    const n = players.length;
    seatsEl.innerHTML = "";
    players.forEach((p, idx) => {
      const angle = (idx / Math.max(n, 1)) * Math.PI * 2 - Math.PI / 2;
      const rx = 42; // % ellipse x radius
      const ry = 37; // % ellipse y radius
      const x = 50 + Math.cos(angle) * rx;
      const y = 50 + Math.sin(angle) * ry;
      const { mood, bubble } = computePlayerMoodAndBubble(p, room, cards, pairs);
      const isMe = p.name === state.name;

      const seat = document.createElement("div");
      seat.className = `seat state-${mood}` + (isMe ? " is-me" : "");
      seat.style.left = `${x.toFixed(2)}%`;
      seat.style.top = `${y.toFixed(2)}%`;
      seat.innerHTML = `
        <div class="seat-bubble">${esc(bubble)}</div>
        <div class="seat-avatar-wrap">${renderAvatarSvg(p.avatar_id || "cat", mood, p.avatar_color || "")}</div>
        <div class="seat-name">${p.is_host ? "👑 " : ""}${esc(p.name)}</div>
      `;
      seatsEl.appendChild(seat);
    });
  }

  function renderPodium(containerEl, players, room) {
    if (!containerEl) return;
    if (players.length === 0) { containerEl.innerHTML = ""; return; }
    const sorted = [...players].sort((a, b) => b.score - a.score || (a.total_deviation || 0) - (b.total_deviation || 0));
    const slots = [];
    if (sorted[1]) slots.push({ rank: 2, p: sorted[1], mood: "ready", crown: "" });
    if (sorted[0]) slots.push({ rank: 1, p: sorted[0], mood: "excited", crown: "👑" });
    if (sorted[2]) slots.push({ rank: 3, p: sorted[2], mood: "idle", crown: "" });

    containerEl.innerHTML = `
      <div class="podium-title">🏆 PODIUM · 颁奖台</div>
      <div class="podium-stage">
        ${slots.map(s => `
          <div class="podium-slot rank-${s.rank}">
            <div class="podium-avatar">
              ${s.crown ? `<span class="podium-crown">${s.crown}</span>` : ""}
              ${renderAvatarSvg(s.p.avatar_id || "cat", s.mood, s.p.avatar_color || "")}
            </div>
            <div class="podium-player-name">${esc(s.p.name)}</div>
            <div class="podium-player-score">${s.p.score} 分${room.use_deviation_rank ? ` · 偏${s.p.total_deviation || 0}` : ""}</div>
            <div class="podium-block">${s.rank}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderWaiting(room, players) {
    $("waiting-player-count").textContent = String(players.length);
    const list = $("waiting-player-list");
    list.innerHTML = players.map(p =>
      `<li class="${p.is_host ? "is-host" : ""}">${p.is_host ? "👑 " : ""}${esc(p.name)}</li>`
    ).join("");

    const meObj = players.find(p => p.name === state.name);
    if (meObj?.avatar_id) state.avatarId = meObj.avatar_id;
    if (meObj && typeof meObj.avatar_color === "string") state.avatarColor = meObj.avatar_color;

    async function pushAvatarUpdate(avatarId, avatarColor, label) {
      state.avatarId = avatarId;
      state.avatarColor = avatarColor;
      try {
        const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/avatar`, {
          method: "POST",
          body: JSON.stringify({ name: state.name, avatarId, avatarColor })
        });
        state.data = data;
        renderRoom();
        if (label) toast(label);
      } catch (e) {
        toast(e.message);
      }
    }

    renderAvatarPicker("room-avatar-picker", state.avatarId, state.avatarColor, (av) => {
      pushAvatarUpdate(av.id, state.avatarColor, `已切换形象：${av.name}`);
    });
    renderColorSwatches("room-color-swatches", state.avatarColor, (hex) => {
      pushAvatarUpdate(state.avatarId, hex, hex ? "已切换配色！" : "已恢复原色");
    });

    const host = isHost();
    $("host-controls-body").classList.toggle("hidden", !host);
    $("non-host-wait-tip").classList.toggle("hidden", host);
    if (host) {
      if (document.activeElement !== $("lobby-mode")) $("lobby-mode").value = room.mode;
      if (document.activeElement !== $("lobby-scoring")) $("lobby-scoring").value = room.scoring;
      if (document.activeElement !== $("lobby-theme-pack")) $("lobby-theme-pack").value = room.theme_pack || "anime";
      if (document.activeElement !== $("lobby-submit-duration")) $("lobby-submit-duration").value = room.submit_duration || 90;
      if (document.activeElement !== $("lobby-action-duration")) $("lobby-action-duration").value = room.action_duration || 120;
      if (document.activeElement !== $("lobby-use-deviation")) $("lobby-use-deviation").checked = Boolean(room.use_deviation_rank);
      if (document.activeElement !== $("lobby-use-guess")) $("lobby-use-guess").checked = Boolean(room.use_guess_bonus);
      $("lobby-coop-options").classList.toggle("hidden", $("lobby-mode").value !== "coop");
    }
  }

  function renderSubmitting(room, cards) {
    const myCard = getMyCard();
    const numEl = $("my-secret-number");
    if (state.secretMasked) {
      numEl.textContent = "••";
      numEl.classList.add("masked");
      $("btn-toggle-secret").textContent = "显示秘密数字";
    } else {
      numEl.textContent = myCard ? String(myCard.card_number) : "--";
      numEl.classList.remove("masked");
      $("btn-toggle-secret").textContent = "隐藏数字防偷窥";
    }

    $("submit-progress-text").textContent = `${room.submitted_count} / ${room.total_players}`;
    $("submit-status-list").innerHTML = cards.map(c =>
      `<li class="${c.submitted ? "done" : ""}">${c.submitted ? "✓ " : "… "}${esc(c.player_name)}</li>`
    ).join("");

    $("btn-host-skip-submit").classList.toggle("hidden", !isHost());
    $("btn-submit-clue").textContent = myCard?.submitted ? "修改已提交的线索" : "确认提交线索";

    if (!state.animeLoaded) {
      state.animeLoaded = true;
      loadAnimeLibrary("");
    }
  }

  function orderedCards(room, cards) {
    const byId = new Map(cards.map(c => [c.id, c]));
    const out = [];
    for (const id of room.order_ids || []) {
      if (byId.has(id)) {
        out.push(byId.get(id));
        byId.delete(id);
      }
    }
    for (const left of byId.values()) out.push(left);
    return out;
  }

  function renderOrdering(room, cards) {
    const myCard = getMyCard();
    $("ordering-my-num").textContent = myCard ? String(myCard.card_number) : "--";
    $("btn-lock-reveal").classList.toggle("hidden", !isHost());

    const track = $("ordering-track");
    const list = orderedCards(room, cards);
    track.innerHTML = "";

    list.forEach((c, idx) => {
      const cardEl = document.createElement("div");
      const mine = c.player_name === state.name;
      cardEl.className = "clue-card draggable" + (mine ? " mine" : "");
      cardEl.draggable = true;
      cardEl.dataset.cardId = String(c.id);

      const numBadge = mine && c.card_number !== null ? `<span class="clue-num-badge">${c.card_number}</span>` : `<span class="clue-num-badge" style="background:#94a3b8">?</span>`;
      cardEl.innerHTML = `
        <div class="clue-rank"><span>第 ${idx + 1} 位</span>${numBadge}</div>
        ${c.anime_char_image ? `<img class="clue-avatar" src="${esc(c.anime_char_image)}" alt="${esc(c.anime_char_name)}" loading="lazy" />` : ""}
        ${c.anime_char_name ? `<div class="clue-char-name">${esc(c.anime_char_name)}</div>` : ""}
        <div class="clue-text">${esc(c.clue_text || (c.anime_char_name ? "" : "（未提交线索）"))}</div>
        <div class="clue-player">${esc(c.player_name)}${mine ? "（我）" : ""}</div>
        <div class="move-controls">
          <button type="button" data-dir="-1" ${idx === 0 ? "disabled" : ""}>←</button>
          <button type="button" data-dir="1" ${idx === list.length - 1 ? "disabled" : ""}>→</button>
        </div>
      `;

      // Move buttons (mobile friendly)
      cardEl.querySelectorAll(".move-controls button").forEach(btn => {
        btn.addEventListener("click", () => {
          const dir = Number(btn.dataset.dir);
          const next = list.map(item => item.id);
          const swapIdx = idx + dir;
          if (swapIdx < 0 || swapIdx >= next.length) return;
          [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
          pushOrder(next);
        });
      });

      // Drag and drop (desktop)
      cardEl.addEventListener("dragstart", () => {
        state.dragCardId = c.id;
        cardEl.classList.add("dragging");
      });
      cardEl.addEventListener("dragend", () => {
        state.dragCardId = null;
        cardEl.classList.remove("dragging");
        track.querySelectorAll(".drag-over").forEach(el => el.classList.remove("drag-over"));
      });
      cardEl.addEventListener("dragover", (e) => {
        e.preventDefault();
        cardEl.classList.add("drag-over");
      });
      cardEl.addEventListener("dragleave", () => cardEl.classList.remove("drag-over"));
      cardEl.addEventListener("drop", (e) => {
        e.preventDefault();
        cardEl.classList.remove("drag-over");
        if (state.dragCardId === null || state.dragCardId === c.id) return;
        const ids = list.map(item => item.id);
        const fromIdx = ids.indexOf(state.dragCardId);
        const toIdx = ids.indexOf(c.id);
        if (fromIdx < 0 || toIdx < 0) return;
        ids.splice(fromIdx, 1);
        ids.splice(toIdx, 0, state.dragCardId);
        pushOrder(ids);
      });

      track.appendChild(cardEl);
    });

    // Optional pre-reveal guess bar
    const guessPanel = $("guess-panel");
    if (room.use_guess_bonus) {
      guessPanel.classList.remove("hidden");
      const guessedCount = cards.filter(c => c.has_guessed).length;
      $("guess-progress").textContent = `已竞猜：${guessedCount} / ${cards.length}`;
      const myGuess = myCard?.guess_target || "";
      const btnWrap = $("guess-buttons");
      btnWrap.innerHTML = "";

      const perfectBtn = document.createElement("button");
      perfectBtn.type = "button";
      perfectBtn.className = "guess-btn" + (myGuess === "perfect" ? " active" : "");
      perfectBtn.textContent = "✨ 押：全员完美升序";
      perfectBtn.addEventListener("click", () => submitGuess("perfect"));
      btnWrap.appendChild(perfectBtn);

      list.forEach((c, idx) => {
        if (idx === 0) return; // position 1 has no left neighbor to compare
        const b = document.createElement("button");
        b.type = "button";
        const val = String(c.id);
        b.className = "guess-btn" + (myGuess === val ? " active" : "");
        b.textContent = `💥 押：第 ${idx + 1} 位翻车（${c.player_name}）`;
        b.addEventListener("click", () => submitGuess(val));
        btnWrap.appendChild(b);
      });
    } else {
      guessPanel.classList.add("hidden");
    }
  }

  async function submitGuess(target) {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/guess`, {
        method: "POST",
        body: JSON.stringify({ name: state.name, target })
      });
      state.data = data;
      renderRoom();
      toast(target === "perfect" ? "已押注：全员完美升序" : "已锁定你的翻车位竞猜");
    } catch (e) {
      toast(e.message);
    }
  }

  async function pushOrder(orderIds) {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/order`, {
        method: "POST",
        body: JSON.stringify({ name: state.name, orderIds })
      });
      state.data = data;
      renderRoom();
    } catch (e) {
      toast(e.message);
    }
  }

  function renderPairing(room, cards, pairs) {
    const myCard = getMyCard();
    $("pairing-my-num").textContent = myCard ? String(myCard.card_number) : "--";
    $("btn-pair-reveal").classList.toggle("hidden", !isHost());

    const accepted = pairs.filter(p => p.status === "accepted");
    const lockedSet = new Set();
    accepted.forEach(p => { lockedSet.add(p.from_player); lockedSet.add(p.to_player); });

    const lockedBar = $("locked-pairs-bar");
    lockedBar.innerHTML = accepted.map(p =>
      `<span class="pair-pill">💗 ${esc(p.from_player)} × ${esc(p.to_player)}</span>`
    ).join("");

    // Incoming invites for me
    const incoming = pairs.filter(p => p.status === "pending" && p.to_player === state.name);
    const invEl = $("incoming-invites");
    if (incoming.length > 0 && !lockedSet.has(state.name)) {
      invEl.classList.remove("hidden");
      invEl.innerHTML = incoming.map(p => `
        <div class="invite-row">
          <span><strong>${esc(p.from_player)}</strong> 想和你牵红线！</span>
          <span>
            <button class="btn-primary" style="padding:5px 12px;font-size:0.82rem;" data-pair="${p.id}" data-accept="1">接受锁定</button>
            <button class="btn-ghost" style="padding:5px 10px;font-size:0.82rem;" data-pair="${p.id}" data-accept="0">婉拒</button>
          </span>
        </div>
      `).join("");
      invEl.querySelectorAll("button").forEach(btn => {
        btn.addEventListener("click", () => respondPair(Number(btn.dataset.pair), btn.dataset.accept === "1"));
      });
    } else {
      invEl.classList.add("hidden");
    }

    const myPending = pairs.find(p => p.status === "pending" && p.from_player === state.name);
    const grid = $("pairing-grid");
    grid.innerHTML = "";
    for (const c of cards) {
      const mine = c.player_name === state.name;
      const locked = lockedSet.has(c.player_name);
      const isInvitedByMe = myPending?.to_player === c.player_name;
      const el = document.createElement("div");
      el.className = "clue-card" + (mine ? " mine" : "");
      el.innerHTML = `
        <div class="clue-rank">
          <span>${esc(c.player_name)}${mine ? "（我）" : ""}</span>
          ${mine && c.card_number !== null ? `<span class="clue-num-badge">${c.card_number}</span>` : ""}
        </div>
        ${c.anime_char_image ? `<img class="clue-avatar" src="${esc(c.anime_char_image)}" alt="${esc(c.anime_char_name)}" loading="lazy" />` : ""}
        ${c.anime_char_name ? `<div class="clue-char-name">${esc(c.anime_char_name)}</div>` : ""}
        <div class="clue-text">${esc(c.clue_text || (c.anime_char_name ? "" : "（未提交）"))}</div>
        ${!mine && !locked && !lockedSet.has(state.name)
          ? `<button class="${isInvitedByMe ? "btn-ghost" : "btn-secondary"} btn-block" style="padding:6px 8px;font-size:0.82rem;" type="button">${isInvitedByMe ? "已发送邀请…" : "💗 发起牵红线"}</button>`
          : (locked ? `<span class="pair-pill" style="text-align:center;">已锁定</span>` : "")}
      `;
      const reqBtn = el.querySelector("button");
      if (reqBtn && !isInvitedByMe) {
        reqBtn.addEventListener("click", () => requestPair(c.player_name));
      }
      grid.appendChild(el);
    }
  }

  async function requestPair(target) {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/pair-request`, {
        method: "POST",
        body: JSON.stringify({ name: state.name, target })
      });
      state.data = data;
      renderRoom();
      toast(`已向 ${target} 发起红线邀请`);
    } catch (e) {
      toast(e.message);
    }
  }

  async function respondPair(pairId, accept) {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/pair-respond`, {
        method: "POST",
        body: JSON.stringify({ name: state.name, pairId, accept })
      });
      state.data = data;
      renderRoom();
    } catch (e) {
      toast(e.message);
    }
  }

  function startFlipSequence(total, key) {
    state.lastRevealKey = key;
    state.revealProgress = 0;
    clearInterval(state.revealTimer);
    state.revealTimer = setInterval(() => {
      state.revealProgress++;
      if (state.revealProgress >= total) {
        clearInterval(state.revealTimer);
        state.revealTimer = null;
      }
      renderRevealCards();
    }, 680);
  }

  function renderRevealCards() {
    const summary = state.data?.room?.last_summary;
    if (!summary || summary.mode !== "coop") return;
    const track = $("reveal-coop-track");
    const list = summary.ordered_results || [];
    track.innerHTML = "";
    list.forEach((c, idx) => {
      const flipped = idx < state.revealProgress;
      const cls = flipped ? (c.is_step_ok ? "flip-ok" : "flip-bad") : "";
      const el = document.createElement("div");
      el.className = `clue-card ${cls}`;
      el.innerHTML = `
        <div class="clue-rank">
          <span>第 ${idx + 1} 位</span>
          <span class="clue-num-badge">${flipped ? c.card_number : "?"}</span>
        </div>
        ${c.anime_char_image ? `<img class="clue-avatar" src="${esc(c.anime_char_image)}" alt="${esc(c.anime_char_name)}" loading="lazy" />` : ""}
        ${c.anime_char_name ? `<div class="clue-char-name">${esc(c.anime_char_name)}</div>` : ""}
        <div class="clue-text">${esc(c.clue_text || "")}</div>
        <div class="clue-player">${esc(c.player_name)}${flipped ? ` · 真实第 ${c.true_rank} 名` : ""}</div>
      `;
      track.appendChild(el);
    });
  }

  function renderReveal(room, players) {
    const summary = room.last_summary;
    if (!summary) return;
    const nextBtn = $("btn-next-round");
    const isFinal = (room.mode === "coop" && room.scoring === "classic" && room.lives <= 0)
      || room.round_num >= room.max_rounds;
    nextBtn.textContent = isFinal ? "查看总结算" : "进入下一局";
    nextBtn.classList.toggle("hidden", !isHost());

    const awardsEl = $("reveal-awards");
    awardsEl.innerHTML = "";

    if (summary.mode === "coop") {
      $("reveal-coop-track").classList.remove("hidden");
      $("reveal-pair-grid").classList.add("hidden");
      $("btn-replay-flip").classList.remove("hidden");

      $("reveal-title").textContent = summary.is_perfect
        ? "🎊 全员完美升序！默契爆棚！"
        : `🎉 翻牌揭晓 · 正序 ${summary.correct_steps} 处，逆序 ${summary.mistakes} 处`;
      $("reveal-subtitle").textContent = `本局全员各得 +${summary.score_delta} 分`
        + (room.scoring === "classic" ? ` · 当前生命 ${room.lives} / 3` : "");

      const revealKey = `${room.code}-${room.round_num}`;
      if (state.lastRevealKey !== revealKey) {
        startFlipSequence((summary.ordered_results || []).length, revealKey);
      }
      renderRevealCards();

      if (summary.awards?.biggest_outlier) {
        const o = summary.awards.biggest_outlier;
        awardsEl.innerHTML += `
          <div class="award-badge highlight">
            🤣 <strong>计量单位独立奖：${esc(o.player_name)}</strong><br/>
            数字 <strong>${o.card_number}</strong>（放第 ${o.placed_rank} 位，实际第 ${o.true_rank} 位），线索：「${esc(o.clue_text)}」
          </div>`;
      }
      if (summary.awards?.best_anime_user) {
        const b = summary.awards.best_anime_user;
        awardsEl.innerHTML += `
          <div class="award-badge">
            🎴 <strong>二次元老饕奖：${esc(b.player_name)}</strong><br/>
            选用了角色「${esc(b.anime_char_name)}」，偏差仅 ${b.deviation} 位
          </div>`;
      }
      if (summary.use_guess_bonus && (summary.guess_results || []).length > 0) {
        awardsEl.innerHTML += `
          <div class="award-badge">
            🎲 <strong>翻牌前竞猜结算</strong><br/>
            ${summary.guess_results.map(g => `${esc(g.player_name)} 押「${esc(g.label)}」${g.hit ? "✅ +2" : "❌ +0"}`).join(" · ")}
          </div>`;
      }
    } else {
      $("reveal-coop-track").classList.add("hidden");
      $("reveal-pair-grid").classList.remove("hidden");
      $("btn-replay-flip").classList.add("hidden");

      const perfectCount = (summary.perfect_pairs || []).length;
      $("reveal-title").textContent = perfectCount > 0
        ? `💘 出现 ${perfectCount} 对正好 100 的天选搭档！`
        : "💗 红线揭晓结果";
      $("reveal-subtitle").textContent = "相加 ≤ 100 且最接近 100 得分最高，超过 100 则爆牌 0 分。";

      const pairGrid = $("reveal-pair-grid");
      pairGrid.innerHTML = (summary.pairs || []).map(p => `
        <div class="pair-result-card ${p.is_perfect_100 ? "perfect" : (p.is_bust ? "bust" : "")}">
          <div class="pair-result-head">
            <span>${p.is_perfect_100 ? "💘 天选" : (p.is_bust ? "💥 爆牌" : `#${p.rank}`)}</span>
            <span class="pair-sum">${p.num_a} + ${p.num_b} = ${p.sum}</span>
          </div>
          <div style="font-size:0.86rem;font-weight:700;">${esc(p.player_a)}：${esc(p.clue_a)}</div>
          <div style="font-size:0.86rem;font-weight:700;margin-top:3px;">${esc(p.player_b)}：${esc(p.clue_b)}</div>
          <div class="hint" style="margin-top:6px;">${p.score_award > 0 ? `每人 +${p.score_award} 分` : "0 分"}</div>
        </div>
      `).join("");

      if ((summary.unpaired || []).length > 0) {
        awardsEl.innerHTML += `
          <div class="award-badge">
            🥲 本局落单：${summary.unpaired.map(u => `${esc(u.player_name)}(${u.card_number})`).join("、")}
          </div>`;
      }
    }

    renderPodium($("reveal-podium-wrap"), players, room);
    renderLeaderboard($("reveal-leaderboard"), players, room.use_guess_bonus);
    const devCard = $("reveal-deviation-card");
    const showDev = room.mode === "coop" && room.use_deviation_rank;
    devCard.classList.toggle("hidden", !showDev);
    if (showDev) renderDeviationBoard($("reveal-deviation-board"), players);
  }

  function renderFinished(room, players) {
    $("finished-summary").textContent = `共完成 ${room.round_num} 局 · ${room.mode === "pair" ? "红线配对" : "蛛丝合作"}模式`;
    renderPodium($("finished-podium-wrap"), players, room);
    renderLeaderboard($("finished-leaderboard"), players, room.use_guess_bonus);
    const devWrap = $("finished-deviation-wrap");
    const showDev = room.mode === "coop" && room.use_deviation_rank;
    devWrap.classList.toggle("hidden", !showDev);
    if (showDev) renderDeviationBoard($("finished-deviation-board"), players);
    $("btn-restart-game").classList.toggle("hidden", !isHost());
    $("finished-wait-tip").classList.toggle("hidden", isHost());
  }

  function renderLeaderboard(el, players, showGuessBreakdown = false) {
    const sorted = [...players].sort((a, b) => b.score - a.score || (a.total_deviation || 0) - (b.total_deviation || 0));
    el.innerHTML = sorted.map((p, idx) => {
      const bonusNote = showGuessBreakdown && (p.guess_bonus_score || 0) > 0
        ? ` <span class="hint" style="font-size:0.78rem;">(含竞猜 +${p.guess_bonus_score})</span>`
        : "";
      return `
        <li class="${idx === 0 ? "top1" : ""}">
          <span>${idx === 0 ? "🏆 " : `${idx + 1}. `}${esc(p.name)}${p.is_host ? " 👑" : ""}</span>
          <span>${p.score} 分${bonusNote}</span>
        </li>
      `;
    }).join("");
  }

  function renderDeviationBoard(el, players) {
    const sorted = [...players].sort((a, b) => (a.total_deviation || 0) - (b.total_deviation || 0) || b.score - a.score);
    el.innerHTML = sorted.map((p, idx) => `
      <li class="${idx === 0 ? "top1" : ""}">
        <span>${idx === 0 ? "🎯 " : `${idx + 1}. `}${esc(p.name)}${p.is_host ? " 👑" : ""}</span>
        <span>累计偏差 ${p.total_deviation || 0}</span>
      </li>
    `).join("");
  }

  // Event bindings
  $("btn-rules-modal").addEventListener("click", () => $("rules-modal").classList.remove("hidden"));
  $("btn-close-rules").addEventListener("click", () => $("rules-modal").classList.add("hidden"));
  $("rules-modal").addEventListener("click", (e) => {
    if (e.target === $("rules-modal")) $("rules-modal").classList.add("hidden");
  });

  $("create-mode").addEventListener("change", () => {
    $("create-coop-options").classList.toggle("hidden", $("create-mode").value !== "coop");
  });
  $("lobby-mode").addEventListener("change", () => {
    $("lobby-coop-options").classList.toggle("hidden", $("lobby-mode").value !== "coop");
  });

  $("btn-create-room").addEventListener("click", async () => {
    $("create-msg").textContent = "";
    const hostName = $("create-name").value.trim();
    if (!hostName) { $("create-msg").textContent = "请输入你的昵称"; return; }
    try {
      const data = await api("/api/ito/rooms", {
        method: "POST",
        body: JSON.stringify({
          hostName,
          roomName: $("create-room-name").value.trim(),
          mode: $("create-mode").value,
          scoring: $("create-scoring").value,
          themePack: $("create-theme-pack").value,
          maxRounds: Number($("create-rounds").value),
          submitDuration: Number($("create-submit-duration").value) || 90,
          actionDuration: Number($("create-action-duration").value) || 120,
          useDeviationRank: $("create-use-deviation").checked,
          useGuessBonus: $("create-use-guess").checked,
          avatarId: state.avatarId,
          avatarColor: state.avatarColor
        })
      });
      saveSession(data.room.code, hostName);
      state.data = data;
      renderRoom();
      startPolling();
    } catch (e) {
      $("create-msg").textContent = e.message;
    }
  });

  $("btn-join-room").addEventListener("click", async () => {
    $("join-msg").textContent = "";
    const code = $("join-code").value.trim().toUpperCase();
    const name = $("join-name").value.trim();
    if (code.length < 4) { $("join-msg").textContent = "请输入 6 位房间号"; return; }
    if (!name) { $("join-msg").textContent = "请输入你的昵称"; return; }
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(code)}/join`, {
        method: "POST",
        body: JSON.stringify({ name, avatarId: state.avatarId, avatarColor: state.avatarColor })
      });
      saveSession(data.room.code, name);
      state.data = data;
      renderRoom();
      startPolling();
    } catch (e) {
      $("join-msg").textContent = e.message;
    }
  });

  $("btn-copy-code").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(state.code);
      toast(`房间号 ${state.code} 已复制`);
    } catch {
      toast(`房间号：${state.code}`);
    }
  });

  $("btn-leave-room").addEventListener("click", () => {
    window.ItoScene3D?.dispose();
    clearSession();
    state.animeLoaded = false;
    state.lastRevealKey = "";
    clearSelectedChar();
    switchView("lobby");
  });

  const btnToggle3D = $("btn-toggle-3d");
  if (btnToggle3D) {
    btnToggle3D.addEventListener("click", () => {
      state.use3D = !state.use3D;
      try { localStorage.setItem(USE_3D_KEY, state.use3D ? "1" : "0"); } catch {}
      if (state.data) renderRoundtable(state.data.room, state.data.players, state.data.cards || [], state.data.pairs || []);
    });
  }

  $("btn-start-game").addEventListener("click", async () => {
    try {
      const customText = $("custom-theme-input").value.trim();
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/start`, {
        method: "POST",
        body: JSON.stringify({
          name: state.name,
          mode: $("lobby-mode").value,
          scoring: $("lobby-scoring").value,
          themePack: $("lobby-theme-pack").value,
          submitDuration: Number($("lobby-submit-duration").value) || 90,
          actionDuration: Number($("lobby-action-duration").value) || 120,
          useDeviationRank: $("lobby-use-deviation").checked,
          useGuessBonus: $("lobby-use-guess").checked,
          customTheme: customText ? { text: customText } : null
        })
      });
      $("custom-theme-input").value = "";
      $("clue-text-input").value = "";
      clearSelectedChar();
      state.lastRevealKey = "";
      state.data = data;
      renderRoom();
    } catch (e) {
      toast(e.message);
    }
  });

  $("btn-toggle-secret").addEventListener("click", () => {
    state.secretMasked = !state.secretMasked;
    renderSubmitting(state.data.room, state.data.cards);
  });

  $("btn-clear-char").addEventListener("click", clearSelectedChar);
  $("btn-anime-search").addEventListener("click", () => loadAnimeLibrary($("anime-search-input").value));
  $("anime-search-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadAnimeLibrary($("anime-search-input").value);
  });
  $("btn-anime-random").addEventListener("click", () => {
    $("anime-search-input").value = "";
    loadAnimeLibrary("");
  });

  $("btn-add-char").addEventListener("click", async () => {
    const nameCn = $("add-char-name").value.trim() || $("anime-search-input").value.trim();
    const anime = $("add-char-anime").value.trim();
    if (!nameCn) {
      toast("请先输入要添加的角色名称");
      return;
    }
    try {
      const res = await api("/api/anime/characters", {
        method: "POST",
        body: JSON.stringify({ nameCn, anime })
      });
      if (res.character) {
        selectAnimeChar(res.character);
        $("add-char-name").value = "";
        $("add-char-anime").value = "";
        toast(res.created ? `已将「${res.character.name_cn || res.character.name}」加入数据库并选中！` : `库中已有该角色，已直接为你选中！`);
        loadAnimeLibrary(res.character.name_cn || res.character.name);
      }
    } catch (e) {
      toast(e.message);
    }
  });

  $("btn-submit-clue").addEventListener("click", async () => {
    const msgEl = $("submit-msg");
    msgEl.classList.remove("ok");
    msgEl.textContent = "";
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/submit`, {
        method: "POST",
        body: JSON.stringify({
          name: state.name,
          clueText: $("clue-text-input").value.trim(),
          animeCharId: state.selectedChar?.id || null
        })
      });
      state.data = data;
      msgEl.classList.add("ok");
      msgEl.textContent = "已提交！等待其他玩家…";
      renderRoom();
    } catch (e) {
      msgEl.textContent = e.message;
    }
  });

  async function hostAdvance() {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/advance`, {
        method: "POST",
        body: JSON.stringify({ name: state.name })
      });
      state.data = data;
      if (data.room.phase === "submitting") {
        $("clue-text-input").value = "";
        clearSelectedChar();
        $("submit-msg").textContent = "";
      }
      renderRoom();
    } catch (e) {
      toast(e.message);
    }
  }

  $("btn-host-skip-submit").addEventListener("click", hostAdvance);
  $("btn-lock-reveal").addEventListener("click", hostAdvance);
  $("btn-pair-reveal").addEventListener("click", hostAdvance);
  $("btn-next-round").addEventListener("click", hostAdvance);

  $("btn-replay-flip").addEventListener("click", () => {
    const len = state.data?.room?.last_summary?.ordered_results?.length || 0;
    if (len > 0) startFlipSequence(len, `${state.code}-${state.data.room.round_num}`);
  });

  $("btn-restart-game").addEventListener("click", async () => {
    try {
      const data = await api(`/api/ito/rooms/${encodeURIComponent(state.code)}/start`, {
        method: "POST",
        body: JSON.stringify({ name: state.name })
      });
      state.lastRevealKey = "";
      $("clue-text-input").value = "";
      clearSelectedChar();
      state.data = data;
      renderRoom();
    } catch (e) {
      toast(e.message);
    }
  });

  // Init lobby avatar & color picker
  function refreshLobbyAvatarPicker() {
    const lbl = $("lobby-avatar-label");
    const curAv = getAvatarList().find(a => a.id === state.avatarId);
    if (lbl && curAv) lbl.textContent = `已选：${curAv.name}${state.avatarColor ? " · 自定义色" : ""}`;
    renderAvatarPicker("lobby-avatar-picker", state.avatarId, state.avatarColor, (av) => {
      state.avatarId = av.id;
      refreshLobbyAvatarPicker();
    });
    renderColorSwatches("lobby-color-swatches", state.avatarColor, (hex) => {
      state.avatarColor = hex;
      refreshLobbyAvatarPicker();
    });
  }
  const lobbyColorCustom = $("lobby-color-custom");
  if (lobbyColorCustom) {
    lobbyColorCustom.addEventListener("input", (e) => {
      state.avatarColor = e.target.value;
      refreshLobbyAvatarPicker();
    });
  }
  refreshLobbyAvatarPicker();

  // Re-render stage once deferred ES module (ito-scene3d.js) finishes loading
  window.addEventListener("load", () => {
    if (state.data && state.use3D) renderRoom();
  });

  // Restore session on load
  const saved = loadSession();
  if (saved) {
    state.code = saved.code;
    state.name = saved.name;
    fetchState().then(() => {
      if (state.data) startPolling();
    });
  } else {
    switchView("lobby");
  }
})();
