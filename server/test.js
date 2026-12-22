// Checks a running server: `npm run dev` in one window, `npm test` in another. Only for a local server, because it creates accounts.
const base = 'http://localhost:8790', rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
let bad = 0, n = 0; const ok = (what, v) => { n++; if (!v) { bad++; console.log('FAIL', what); } }, sleep = t => new Promise(r => setTimeout(r, t));
function person() { let jar = ''; const go = async (path, data, h = {}) => { const r = await fetch(base + '/api/' + path, { method: data === undefined ? 'GET' : 'POST', headers: { origin: base, cookie: jar, ...(data === undefined ? {} : { 'content-type': 'application/json' }), ...h }, body: data === undefined ? undefined : JSON.stringify(data) });
  const c = r.headers.get('set-cookie'); if (c) { jar = c.split(';')[0]; go.flags = c; } return { s: r.status, j: await r.json() }; }; return go; }
const today = Math.floor((Date.now() - Date.UTC(2026, 11, 22)) / 864e5) + 1, id = rnd(3), A = person(), B = person(), G = person(), ka = rnd(32), kb = rnd(32), a = 'ann_' + id, b = 'bob_' + id; let r;

r = await G('me'); ok('guest', r.s == 200 && r.j.user === null);
r = await A('signup', { name: a, key: ka }); ok('signup', r.s == 200 && r.j.user.name == a && /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/.test(r.j.code)); const code = r.j.code;
ok('cookie flags', /HttpOnly; Secure; SameSite=Lax/.test(A.flags)); ok('me', (await A('me')).j.user?.name == a); await B('signup', { name: b, key: kb });
ok('taken, any case', (await G('signup', { name: a.toUpperCase(), key: ka })).s == 409); ok('bad name', (await G('signup', { name: '<b>', key: ka })).s == 400); ok('bad key', (await G('signup', { name: 'zz' + id, key: 'password' })).s == 400);
ok('wrong origin', (await A('save', { name: 'me', data: {} }, { origin: 'https://evil.example' })).s == 403); ok('not JSON', (await A('save', { name: 'me', data: {} }, { 'content-type': 'text/plain' })).s == 415);
ok('save', (await A('save', { name: 'day1', data: { res: [1] } })).s == 200); ok('own save back', (await A('saves')).j.day1?.res[0] == 1); ok('others see nothing', Object.keys((await B('saves')).j).length == 0); ok('guest saves', (await G('saves')).s == 401 && (await G('save', { name: 'me', data: {} })).s == 401);
ok('bad saves', (await A('save', { name: 'day99999', data: {} })).s == 400 && (await A('save', { name: '../x', data: {} })).s == 400 && (await A('save', { name: 'me', data: { x: 'y'.repeat(20000) } })).s == 413);
const count = async s => (await G('scores?day=' + today)).j.hist.find(h => h[0] == s)?.[1] || 0, was = await count(415), was2 = await count(420);
await A('score', { day: today, s: 415 }); await A('score', { day: today, s: 700 }); await B('score', { day: today, s: 420 }); ok('first score counts once', await count(415) == was + 1 && (await A('scores?day=' + today)).j.mine == 415);
ok('bad scores', (await A('score', { day: today, s: 705 })).s == 400 && (await A('score', { day: today, s: 3 })).s == 400 && (await A('score', { day: today + 5, s: 5 })).s == 400 && (await G('score', { day: today, s: 5 })).s == 401);
ok('feedback', (await G('feedback', { k: 'nope', t: ' hi ' })).s == 200 && (await G('feedback', { k: 'idea', t: ' ' })).s == 400); ok('hit', (await G('hit', { day: today, add: { v: 1, junk: 5 } })).s == 200);
ok('no such path', (await G('constructor')).s == 404 && (await G('toString', {})).s == 404);
r = await G('reset', { name: a, key: rnd(32), code: 'AAAA-AAAA-AAAA-AAAA' }); ok('wrong code', r.s == 403); const ka2 = rnd(32), A2 = person();
r = await A2('reset', { name: a, key: ka2, code: code.toLowerCase().replaceAll('-', ' ') }); ok('reset', r.s == 200 && r.j.code != code); ok('old device out', (await A('me')).j.user === null); ok('code used up', (await G('reset', { name: a, key: ka, code })).s == 403);
ok('old password', (await A('login', { name: a, key: ka })).s == 403); ok('new password', (await A('login', { name: a.toUpperCase(), key: ka2 })).s == 200); await A('logout', {}); ok('logged out', (await A('me')).j.user === null);
let codes = []; for (let i = 0; i < 12; i++) codes.push((await G('login', { name: b, key: ka })).s); ok('guesses limited ' + codes, codes[0] == 403 && codes[11] == 429);
ok('delete needs password', (await A2('delete', { key: ka })).s == 403); ok('delete', (await A2('delete', { key: ka2 })).s == 200 && await count(415) == was && await count(420) == was2 + 1); ok('gone', (await A2('me')).j.user === null); r = await B('delete', { key: kb }); ok('delete b ' + r.s, r.s == 429 || r.s == 200);

// rooms
const room = 'zug-' + [...crypto.getRandomValues(new Uint8Array(4))].map(x => String.fromCharCode(97 + x % 26)).join('');
const join = (name, key = rnd(16)) => new Promise((res, rej) => { const w = new WebSocket(`${base.replace('http', 'ws')}/api/room/${name}?key=${key}`, { headers: { origin: base } }), o = { w, key, got: [], set: x => w.send(JSON.stringify({ set: x })) }; w.onmessage = e => { const m = JSON.parse(e.data); if (m.me) { o.me = m.me; o.all = m.all; res(o); } else o.got.push(m); }; w.onclose = e => { o.closed = e.code; rej(Error('closed')); }; w.onerror = () => rej(Error('refused')); });
const h = await join(room), g = await join(room); ok('sees host', g.all.some(p => p[0] == h.me)); h.set({ st: { host: h.me, rev: 1 }, name: 'H' }); await sleep(150); ok('state passed on', g.got.some(m => m.set?.st?.rev == 1));
g.set({ st: { host: g.me, rev: 99 }, name: 'G' }); await sleep(150); ok('only the host changes the game', h.got.some(m => m.set?.name == 'G') && !h.got.some(m => m.set?.st));
const h2 = await join(room, h.key); await sleep(150); ok('same seat after reconnect', h2.me == h.me && h.closed == 4000); h2.set({ st: { host: h.me, rev: 2 } }); await sleep(150); ok('still host', g.got.some(m => m.set?.st?.rev == 2));
h2.w.close(); await sleep(300); ok('leaving is told', g.got.some(m => m.bye && m.peer == h.me)); const late = await join(room); g.set({ st: { host: g.me, rev: 3 } }); await sleep(150); ok('takeover', late.got.some(m => m.set?.st?.rev == 3));
for (let i = 0; i < 200; i++) if (late.w.readyState == 1) late.set({ typ: 'x' + i }); await sleep(400); ok('flood cut off ' + late.closed, late.closed == 1008);
ok('bad origin room', await new Promise(r => { const w = new WebSocket(`${base.replace('http', 'ws')}/api/room/lobby?key=${rnd(16)}`, { headers: { origin: 'https://evil.example' } }); w.onopen = () => r(false); w.onerror = () => r(true); }));
const l1 = await join('lobby'), l2 = await join('lobby'); l1.set({ open: { c: 'ABCD', n: 'x', k: 1 }, junk: 1 }); await sleep(150); ok('lobby', l2.got.some(m => m.set?.open?.c == 'ABCD' && !m.set.junk)); l1.w.close(); l2.w.close(); g.w.close();
console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
