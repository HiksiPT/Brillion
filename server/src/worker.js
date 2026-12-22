// Brillion's server: accounts, saves, the score graph, feedback, traffic counts and live rooms.
import { DurableObject } from 'cloudflare:workers';

const DAY = 864e5, FIRST = Date.UTC(2026, 11, 22), KINDS = ['v', 'daily', 'done', 'late', 'inf', 'free', 'zug'], TOPICS = ['idea', 'bug', 'wrong', 'other'];
export const today = () => Math.floor((Date.now() - FIRST) / DAY) + 1;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export class Stop extends Error { constructor(status, say) { super(say); this.status = status; } }
export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

export async function body(req, max = 16384) {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Stop(415, 'Send JSON.');
  if (+req.headers.get('content-length') > max) throw new Stop(413, 'That’s too big.');
  const t = await req.text(); if (t.length > max) throw new Stop(413, 'That’s too big.');
  let v; try { v = JSON.parse(t); } catch { throw new Stop(400, 'That isn’t JSON.'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Stop(400, 'Send an object.');
  return v;
}

// ---------- limits: at most `max` of something per `mins` minutes
async function limit(env, what, max, mins) {
  const now = Date.now(), r = await env.DB.prepare('INSERT INTO tries VALUES (?1, 1, ?2) ON CONFLICT DO UPDATE SET n = CASE WHEN ends < ?3 THEN 1 ELSE n + 1 END, ends = CASE WHEN ends < ?3 THEN ?2 ELSE ends END RETURNING n').bind(what, now + mins * 6e4, now).first();
  if (r.n > max) throw new Stop(429, 'Too many tries. Wait a while, then try again.');
}
// A visitor or address is only ever stored as a hash with that day's random salt, and the salts are deleted
async function salt(env, day) {
  const get = () => env.DB.prepare('SELECT salt FROM salts WHERE day = ?').bind(day).first('salt');
  let s = await get(); if (s) return s;
  const made = await env.DB.prepare('INSERT OR IGNORE INTO salts VALUES (?, ?)').bind(day, random(16)).run();
  if (made.meta.changes) { const old = today() - 1, now = Date.now(); await env.DB.batch([
    env.DB.prepare('DELETE FROM salts WHERE day < ?').bind(old), env.DB.prepare('DELETE FROM visitors WHERE day < ?').bind(old),
    env.DB.prepare('DELETE FROM tries WHERE ends < ?').bind(now), env.DB.prepare('DELETE FROM sessions WHERE ends < ?').bind(now)]); }
  return get();
}
const address = async (env, req) => (await sha(await salt(env, today()) + '|' + (req.headers.get('cf-connecting-ip') || ''))).slice(0, 24);
const localDay = d => { const t = today(); if (!Number.isInteger(d) || d < t - 1 || d > t + 1 || d < 1) throw new Stop(400, 'That isn’t today.'); return d; };

// ---------- accounts. The browser turns the password into a key with 600,000 rounds of PBKDF2, so the password itself never gets here
const COOKIE = '__Host-brillion', LIFE = 180 * DAY;
const cookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax` });
const token = req => (req.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1];
async function who(env, req) {
  const t = token(req); if (!t) return null;
  return env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user WHERE s.id = ? AND s.ends > ?').bind(await sha(t), Date.now()).first();
}
const need = u => { if (!u) throw new Stop(401, 'You’re signed out.'); return u; };
const face = u => u && { id: u.id, name: u.name };
const nameOf = v => { if (typeof v !== 'string' || !/^[A-Za-z0-9_]{3,16}$/.test(v)) throw new Stop(400, 'Usernames are 3 to 16 letters, numbers or underscores.'); return v; };
const keyOf = v => { if (typeof v !== 'string' || !/^[0-9a-f]{64}$/.test(v)) throw new Stop(400, 'That password can’t be used.'); return v; };
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i && i % 4 === 0 ? '-' : '') + 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('');
const bare = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 40);
async function open(env, u, extra = {}) {
  const t = random(32); await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await sha(t), u.id, Date.now() + LIFE).run();
  return json({ user: face(u), ...extra }, 200, cookie(t, LIFE / 1000));
}
const find = (env, name) => env.DB.prepare('SELECT * FROM users WHERE low = ?').bind(name.toLowerCase()).first();
// Wrong guesses are limited per address and name, and per name overall
async function guess(env, req, name) { const low = name.toLowerCase(); await limit(env, `g:${await address(env, req)}:${low}`, 10, 15); await limit(env, `n:${low}`, 100, 60); }

export const routes = {
  'GET me': async (env, req, u) => json({ brillion: 1, user: face(u) }),
  'POST signup': async (env, req) => {
    const b = await body(req), name = nameOf(b.name), key = keyOf(b.key); await limit(env, 's:' + await address(env, req), 30, 60);
    const s = random(16), code = newCode(), u = { id: random(12), name };
    const r = await env.DB.prepare('INSERT OR IGNORE INTO users (id, name, low, salt, pass, code, day) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(u.id, name, name.toLowerCase(), s, await sha(s + key), await sha(s + bare(code)), today()).run();
    if (!r.meta.changes) throw new Stop(409, 'That username is taken.');
    return open(env, u, { code });
  },
  'POST login': async (env, req) => {
    const b = await body(req), name = nameOf(b.name), key = keyOf(b.key); await guess(env, req, name);
    const u = await find(env, name), h = await sha((u?.salt || '') + key);
    if (!u || !same(h, u.pass)) throw new Stop(403, 'That username and password don’t match.');
    return open(env, u);
  },
  // A recovery code sets a new password, signs out every device and is replaced by a new code
  'POST reset': async (env, req) => {
    const b = await body(req), name = nameOf(b.name), key = keyOf(b.key); await guess(env, req, name);
    const u = await find(env, name), h = await sha((u?.salt || '') + bare(b.code));
    if (!u || !same(h, u.code)) throw new Stop(403, 'That username and recovery code don’t match.');
    const s = random(16), code = newCode();
    const r = await env.DB.batch([env.DB.prepare('UPDATE users SET salt = ?, pass = ?, code = ? WHERE id = ? AND code = ?').bind(s, await sha(s + key), await sha(s + bare(code)), u.id, u.code), env.DB.prepare('DELETE FROM sessions WHERE user = ?').bind(u.id)]);
    if (!r[0].meta.changes) throw new Stop(403, 'That username and recovery code don’t match.');
    return open(env, u, { code });
  },
  'POST logout': async (env, req) => { const t = token(req); if (t) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha(t)).run(); return json({}, 200, cookie('', 0)); },
  'POST delete': async (env, req, u) => {
    need(u); const b = await body(req); await guess(env, req, u.name);
    if (!same(await sha(u.salt + keyOf(b.key)), u.pass)) throw new Stop(403, 'That password isn’t right.');
    await env.DB.batch(['sessions', 'saves', 'scores'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE user = ?`).bind(u.id)).concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(u.id)));
    return json({}, 200, cookie('', 0));
  },
  'GET saves': async (env, req, u) => { const r = await env.DB.prepare('SELECT name, data FROM saves WHERE user = ?').bind(need(u).id).all(); return json(Object.fromEntries(r.results.map(x => [x.name, JSON.parse(x.data)]))); },
  'POST save': async (env, req, u) => {
    need(u); const { name, data } = await body(req), d = /^day(\d{1,5})$/.exec(name)?.[1];
    if (name !== 'me' && !(+d >= 1 && +d <= today() + 1) || !data || typeof data !== 'object') throw new Stop(400, 'That can’t be saved.');
    await env.DB.prepare('INSERT INTO saves VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET data = excluded.data').bind(u.id, name, JSON.stringify(data)).run(); return json({});
  },
  // The first score for a day is the one that counts
  'POST score': async (env, req, u) => {
    need(u); const b = await body(req), day = localDay(b.day); if (!Number.isInteger(b.s) || b.s < 0 || b.s > 700 || b.s % 5) throw new Stop(400, 'That isn’t a score.');
    await env.DB.prepare('INSERT OR IGNORE INTO scores VALUES (?, ?, ?)').bind(u.id, day, b.s).run(); return json({});
  },
  'GET scores': async (env, req, u, url) => {
    const day = Math.floor(+url.searchParams.get('day')) || 0, [h, m] = await env.DB.batch([env.DB.prepare('SELECT s, n FROM hist WHERE day = ? AND n > 0').bind(day), env.DB.prepare('SELECT s FROM scores WHERE user = ? AND day = ?').bind(u?.id || '', day)]);
    return json({ hist: h.results.map(x => [x.s, x.n]), mine: m.results[0]?.s ?? null });
  },
  'POST hit': async (env, req) => {
    const b = await body(req, 1000), day = localDay(b.day), now = Date.now(), h = (await sha([await salt(env, day), req.headers.get('cf-connecting-ip'), req.headers.get('user-agent')].join('|'))).slice(0, 24);
    const q = [env.DB.prepare('INSERT INTO visitors VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET seen = excluded.seen').bind(day, h, now)];
    for (const k of KINDS) if (Number.isInteger(b.add?.[k]) && b.add[k] > 0) q.push(env.DB.prepare('INSERT INTO traffic VALUES (?1, ?2, ?3) ON CONFLICT DO UPDATE SET n = n + ?3').bind(day, k, Math.min(20, b.add[k])));
    await env.DB.batch(q); return json({});
  },
  'POST feedback': async (env, req) => {
    const b = await body(req), t = typeof b.t === 'string' ? b.t.trim().slice(0, 1000) : ''; if (!t) throw new Stop(400, 'Write something first.');
    await limit(env, 'f:' + await address(env, req), 10, 60);
    const r = await env.DB.prepare('INSERT INTO feedback (k, t, at) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM feedback) < 2000').bind(TOPICS.includes(b.k) ? b.k : 'other', t, Date.now()).run();
    if (!r.meta.changes) throw new Stop(503, 'The inbox is full right now.'); return json({});
  },
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname.slice(5), origin = req.headers.get('origin');
    try {
      if (url.protocol === 'http:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname) && path !== 'me') throw new Stop(403, 'Use https.');
      const room = /^room\/(lobby|zug-[a-z]{4})$/.exec(path)?.[1];
      // Browsers always send Origin with these, so other sites can't act as a signed-in player
      if ((room || req.method !== 'GET') && origin !== url.origin) throw new Stop(403, 'Wrong origin.');
      if (room) { if (req.headers.get('upgrade') !== 'websocket') throw new Stop(426, 'This is a live room.'); return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req); }
      const go = Object.hasOwn(routes, `${req.method} ${path}`) && routes[`${req.method} ${path}`]; if (!go) throw new Stop(404, 'Nothing here.');
      return await go(env, req, await who(env, req), url);
    } catch (e) { if (e instanceof Stop) return json({ say: e.message }, e.status); console.error(path, e.message); return json({ say: 'Something went wrong. Try again.' }, 500); }
  }
};

// ---------- live rooms. Each player shares a small object with everyone in the room; the room only passes those on.
// It sleeps between messages. If it wakes with nothing in memory, it asks everyone to send their object again.
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.has = new Map(); this.pace = new Map(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); this.tell({ again: 1 }); }
  socks() { return this.ctx.getWebSockets().filter(w => w.readyState === 1); }
  tell(m, not) { const t = JSON.stringify(m); for (const w of this.socks()) if (w !== not) try { w.send(t); } catch {} }
  async fetch(req) {
    const url = new URL(req.url), lobby = url.pathname.endsWith('/lobby'), key = url.searchParams.get('key') || ''; if (!/^[0-9a-f]{32}$/.test(key)) return json({ say: 'No key.' }, 400);
    // The same key gets the same seat back after a dropped connection
    const id = (await sha('peer' + key)).slice(0, 12), old = this.socks().find(w => w.deserializeAttachment().id === id), host = !!old?.deserializeAttachment().host;
    if (this.socks().length - (old ? 1 : 0) >= (lobby ? 1000 : 20)) return json({ say: 'This room is full.' }, 503);
    if (old) { old.serializeAttachment({ id: '', gone: 1 }); old.close(4000, 'replaced'); }
    const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); b.serializeAttachment({ id, lobby, host });
    b.send(JSON.stringify({ me: id, all: this.socks().filter(w => w !== b).map(w => w.deserializeAttachment().id).filter(Boolean).map(p => [p, this.has.get(p) || {}]).filter(p => !lobby || Object.keys(p[1]).length) }));
    if (!lobby) this.tell({ peer: id, set: {} }, b);
    return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(w, t) {
    const at = w.deserializeAttachment(); if (!at?.id) return; if (typeof t !== 'string' || t.length > 12000) return w.close(1009, 'too big');
    const now = Date.now(), p = this.pace.get(at.id) || { n: 60, t: now }; p.n = Math.min(60, p.n + (now - p.t) * .02) - 1; p.t = now; this.pace.set(at.id, p); if (p.n < 0) return w.close(1008, 'too fast');
    let set; try { set = JSON.parse(t).set; } catch {} if (!set || typeof set !== 'object' || Array.isArray(set)) return;
    if (at.lobby) set = { open: set.open ?? null };
    // Only the host may change the game. When the host is gone, a player already in the game can take over
    if (set.st) { const host = this.socks().find(x => x.deserializeAttachment()?.host); if (host ? host !== w : set.st.host !== at.id) delete set.st; else if (!host) w.serializeAttachment({ ...at, host: true }); }
    const mine = { ...this.has.get(at.id), ...set }; for (const k in mine) if (mine[k] === null) delete mine[k]; if (JSON.stringify(mine).length > 16000) return w.close(1009, 'too big');
    this.has.set(at.id, mine); this.tell({ peer: at.id, set }, w);
  }
  webSocketClose(w) { this.drop(w); }
  webSocketError(w) { this.drop(w); }
  drop(w) { const at = w.deserializeAttachment(); try { w.close(); } catch {} if (!at?.id) return; const had = this.has.get(at.id); this.has.delete(at.id); this.pace.delete(at.id); w.serializeAttachment({ id: '' }); if (!at.lobby || !had || Object.keys(had).length) this.tell({ peer: at.id, bye: 1 }, w); }
}
