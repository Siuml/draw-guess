import { generateCode } from "../lib/werewolf-rules.js";
import { hashPassword, verifyPassword } from "../lib/password.js";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}
function isValidUsername(u) {
  const n = String(u || "").trim();
  return n.length >= 2 && n.length <= 50;
}
function isValidPassword(p) {
  return String(p || "").length >= 6;
}

export function registerDrawRoutes(app) {
  app.get("/api/health", async (c) => {
    try {
      await c.env.DB.prepare("SELECT 1").first();
      return c.json({ ok: true, db: "d1_ok" });
    } catch (e) {
      console.error(JSON.stringify({ event: "health_error", error: e.message }));
      return c.json({ ok: false }, 500);
    }
  });

  // ====== Room APIs ======
  app.post("/api/rooms", async (c) => {
    try {
      const body = await c.req.json().catch(() => ({}));
      const { host_name, materials: materialList, column_index, column_name, room_name, admin_password } = body || {};
      if (!host_name || !String(host_name).trim()) return c.json({ ok: false, message: "请输入你的昵称" }, 400);
      if (!Array.isArray(materialList) || materialList.length === 0) return c.json({ ok: false, message: "请上传包含素材的 Excel 文件" }, 400);

      const db = c.env.DB;
      const roomId = crypto.randomUUID();
      let code = generateCode();
      while (await db.prepare("SELECT id FROM rooms WHERE code = ?").bind(code).first()) {
        code = generateCode();
      }

      const host = String(host_name).trim();
      const batch = [
        db.prepare(
          "INSERT INTO rooms (id, code, name, host_name, column_index, column_name, admin_password) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).bind(
          roomId,
          code,
          String(room_name || "").trim(),
          host,
          column_index || 0,
          column_name || "",
          String(admin_password || "").trim()
        )
      ];

      for (const text of materialList) {
        const t = String(text || "").trim();
        if (t) {
          batch.push(db.prepare("INSERT INTO materials (room_id, text) VALUES (?, ?)").bind(roomId, t));
        }
      }
      batch.push(db.prepare("INSERT INTO members (room_id, name) VALUES (?, ?)").bind(roomId, host));

      await db.batch(batch);

      const room = await db.prepare("SELECT * FROM rooms WHERE id = ?").bind(roomId).first();
      const memberCount = await db.prepare("SELECT COUNT(*) as cnt FROM members WHERE room_id = ?").bind(roomId).first();

      return c.json({
        ok: true,
        room,
        member_count: memberCount?.cnt || 1,
        material_count: materialList.length
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "create_room_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.get("/api/rooms/:code", async (c) => {
    try {
      const db = c.env.DB;
      const code = c.req.param("code");
      const room = await db.prepare("SELECT * FROM rooms WHERE code = ?").bind(code).first();
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const [membersRes, materialsRes, roundsRes] = await db.batch([
        db.prepare("SELECT name FROM members WHERE room_id = ? ORDER BY id").bind(room.id),
        db.prepare("SELECT id, text, used FROM materials WHERE room_id = ? ORDER BY id").bind(room.id),
        db.prepare("SELECT round_num, material_text, blank_member, results_json, created_at FROM rounds WHERE room_id = ? ORDER BY round_num DESC").bind(room.id)
      ]);

      const members = membersRes.results || [];
      const materials = materialsRes.results || [];
      const rounds = roundsRes.results || [];

      const { admin_password, ...safeRoom } = room;
      safeRoom.has_admin_password = !!(admin_password && admin_password !== "");

      const viewerName = String(c.req.query("name") || "").trim();
      const suppliedAdmin = String(c.req.query("admin_password") || c.req.header("x-admin-password") || "");
      const isAdmin = !!(admin_password && admin_password !== "" && suppliedAdmin === admin_password);

      const safeRounds = rounds.map(r => {
        const results = JSON.parse(r.results_json);
        if (isAdmin) return { ...r, results };
        const myResult = results.find(x => x.name === viewerName);
        return {
          round_num: r.round_num,
          created_at: r.created_at,
          results: myResult ? [myResult] : []
        };
      });

      return c.json({
        ok: true,
        room: safeRoom,
        members: members.map(r => r.name),
        materials,
        total_materials: materials.length,
        available_materials: materials.filter(r => !r.used).length,
        rounds: safeRounds
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "get_room_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/rooms/:code/join", async (c) => {
    try {
      const body = await c.req.json().catch(() => ({}));
      const { name } = body || {};
      if (!name || !String(name).trim()) return c.json({ ok: false, message: "请输入你的昵称" }, 400);

      const db = c.env.DB;
      const room = await db.prepare("SELECT * FROM rooms WHERE code = ?").bind(c.req.param("code")).first();
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const memberName = String(name).trim();
      const existing = await db.prepare("SELECT id FROM members WHERE room_id = ? AND name = ?").bind(room.id, memberName).first();
      if (existing) return c.json({ ok: false, message: "该昵称已被使用，请换一个" }, 409);

      await db.prepare("INSERT INTO members (room_id, name) VALUES (?, ?)").bind(room.id, memberName).run();

      const { admin_password: _pw, ...safeRoomJoin } = room;
      return c.json({ ok: true, room: safeRoomJoin, member_name: memberName });
    } catch (e) {
      console.error(JSON.stringify({ event: "join_room_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/rooms/:code/draw", async (c) => {
    try {
      const db = c.env.DB;
      const room = await db.prepare("SELECT * FROM rooms WHERE code = ?").bind(c.req.param("code")).first();
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const body = await c.req.json().catch(() => ({}));
      const { name } = body || {};
      if (!name || String(name).trim() !== room.host_name) return c.json({ ok: false, message: "仅房主可操作" }, 403);

      const [availRes, membersRes, cntRow] = await db.batch([
        db.prepare("SELECT id, text FROM materials WHERE room_id = ? AND used = 0").bind(room.id),
        db.prepare("SELECT name FROM members WHERE room_id = ? ORDER BY id").bind(room.id),
        db.prepare("SELECT COUNT(*) as cnt FROM rounds WHERE room_id = ?").bind(room.id)
      ]);

      const availMaterials = availRes.results || [];
      if (!availMaterials.length) return c.json({ ok: false, message: "素材已用完，请重置后再抽" }, 400);

      const members = membersRes.results || [];
      if (members.length < 2) return c.json({ ok: false, message: "至少需要 2 名成员才能抽签" }, 400);

      const mat = availMaterials[Math.floor(Math.random() * availMaterials.length)];
      const blank = members[Math.floor(Math.random() * members.length)];

      const results = members.map(m => ({
        name: m.name,
        is_blank: m.name === blank.name,
        result: m.name === blank.name ? "白板" : mat.text
      }));

      const nextRound = (cntRow.results?.[0]?.cnt || 0) + 1;

      await db.batch([
        db.prepare("INSERT INTO rounds (room_id, material_text, blank_member, results_json, round_num) VALUES (?, ?, ?, ?, ?)")
          .bind(room.id, mat.text, blank.name, JSON.stringify(results), nextRound),
        db.prepare("UPDATE materials SET used = 1 WHERE id = ?").bind(mat.id)
      ]);

      return c.json({
        ok: true,
        round: { round_num: nextRound, material_text: mat.text, blank_member: blank.name, results, created_at: new Date().toISOString() }
      });
    } catch (e) {
      console.error(JSON.stringify({ event: "draw_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/rooms/:code/reset", async (c) => {
    try {
      const db = c.env.DB;
      const room = await db.prepare("SELECT * FROM rooms WHERE code = ?").bind(c.req.param("code")).first();
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const body = await c.req.json().catch(() => ({}));
      const { name } = body || {};
      if (!name || String(name).trim() !== room.host_name) return c.json({ ok: false, message: "仅房主可操作" }, 403);

      const cnt = await db.prepare("SELECT COUNT(*) as cnt FROM rounds WHERE room_id = ?").bind(room.id).first();
      await db.batch([
        db.prepare("UPDATE materials SET used = 0 WHERE room_id = ?").bind(room.id),
        db.prepare("UPDATE rooms SET reset_round_num = ? WHERE id = ?").bind(cnt?.cnt || 0, room.id)
      ]);

      return c.json({ ok: true, message: "素材已重置" });
    } catch (e) {
      console.error(JSON.stringify({ event: "reset_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/rooms/:code/leave", async (c) => {
    try {
      const body = await c.req.json().catch(() => ({}));
      const { name } = body || {};
      if (!name || !String(name).trim()) return c.json({ ok: false, message: "请输入你的昵称" }, 400);

      const db = c.env.DB;
      const room = await db.prepare("SELECT * FROM rooms WHERE code = ?").bind(c.req.param("code")).first();
      if (!room) return c.json({ ok: false, message: "房间不存在" }, 404);

      const memberName = String(name).trim();
      const member = await db.prepare("SELECT id, name FROM members WHERE room_id = ? AND name = ?").bind(room.id, memberName).first();
      if (!member) return c.json({ ok: false, message: "你不在这个房间" }, 404);

      await db.prepare("DELETE FROM members WHERE id = ?").bind(member.id).run();
      const remainingRes = await db.prepare("SELECT name FROM members WHERE room_id = ? ORDER BY id").bind(room.id).all();
      const remaining = remainingRes.results || [];

      if (remaining.length === 0) {
        await db.batch([
          db.prepare("DELETE FROM materials WHERE room_id = ?").bind(room.id),
          db.prepare("DELETE FROM rounds WHERE room_id = ?").bind(room.id),
          db.prepare("DELETE FROM rooms WHERE id = ?").bind(room.id)
        ]);
      } else if (memberName === room.host_name) {
        await db.prepare("UPDATE rooms SET host_name = ? WHERE id = ?").bind(remaining[0].name, room.id).run();
      }

      return c.json({ ok: true });
    } catch (e) {
      console.error(JSON.stringify({ event: "leave_room_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/rooms/:code/admin-login", async (c) => {
    try {
      const db = c.env.DB;
      const room = await db.prepare("SELECT admin_password FROM rooms WHERE code = ?").bind(c.req.param("code")).first();
      if (!room) return c.json({ ok: false, message: "Room not found" }, 404);
      const body = await c.req.json().catch(() => ({}));
      const { password } = body || {};
      if (room.admin_password && room.admin_password !== "" && room.admin_password === password) {
        return c.json({ ok: true, is_admin: true });
      }
      return c.json({ ok: false, is_admin: false, message: "Wrong admin password" }, 403);
    } catch (e) {
      console.error(JSON.stringify({ event: "admin_login_error", error: e.message }));
      return c.json({ ok: false, message: "Server error" }, 500);
    }
  });

  // ====== Auth (migrated from MySQL to D1) ======
  app.post("/api/register", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const { username, email, password, confirmPassword } = body || {};
    if (!isValidUsername(username)) return c.json({ ok: false, message: "用户名长度需 2-50 位" }, 400);
    if (!isValidEmail(email)) return c.json({ ok: false, message: "邮箱格式不正确" }, 400);
    if (!isValidPassword(password)) return c.json({ ok: false, message: "密码至少 6 位" }, 400);
    if (password !== confirmPassword) return c.json({ ok: false, message: "两次密码不一致" }, 400);

    try {
      const pwdHash = await hashPassword(password);
      const res = await c.env.DB.prepare(
        "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)"
      ).bind(String(username).trim(), String(email).trim().toLowerCase(), pwdHash).run();
      return c.json({ ok: true, userId: res.meta?.last_row_id || null });
    } catch (e) {
      if (String(e.message || "").includes("UNIQUE")) {
        return c.json({ ok: false, message: "用户名或邮箱已存在" }, 409);
      }
      console.error(JSON.stringify({ event: "register_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });

  app.post("/api/login", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const { identifier, password } = body || {};
    const idf = String(identifier || "").trim();
    if (!idf) return c.json({ ok: false, message: "请输入账号" }, 400);
    if (!isValidPassword(password)) return c.json({ ok: false, message: "密码至少 6 位" }, 400);

    try {
      const user = await c.env.DB.prepare(
        "SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ? LIMIT 1"
      ).bind(idf, idf.toLowerCase()).first();
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        return c.json({ ok: false, message: "账号或密码错误" }, 401);
      }
      return c.json({ ok: true, user: { id: user.id, username: user.username, email: user.email } });
    } catch (e) {
      console.error(JSON.stringify({ event: "login_error", error: e.message }));
      return c.json({ ok: false, message: "服务器错误" }, 500);
    }
  });
}
