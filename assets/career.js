// Modo Carreira: 3 divisões, subidas e descidas, transferências e substituições.
// Os jogos correm no motor 3D normal; este ficheiro só trata da gestão (liga, plantel, mercado).
(() => {
'use strict';
const KEY = 'nova-career-v1';
const PER_DIV = 12, ROUNDS = 22;
const POS = ['GR', 'DEF', 'MED', 'AVA'];
const SLOTS = [0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3]; // GR LB CB CB RB CM DM CM LW ST RW
const SLOT_NAMES = ['GR', 'DE', 'DC', 'DC', 'DD', 'MC', 'MDC', 'MC', 'EE', 'PL', 'ED'];
const SQUAD = [2, 6, 6, 4], MIN = [2, 5, 4, 3], MAX_SQUAD = 26;
const BASE = [78, 70, 62];
const DIFF = ['hard', 'normal', 'normal'];
const CLUBS = [
  'Atlético Aurora', 'Sporting da Foz', 'União do Castelo', 'Real Miradouro', 'Desportivo Salinas', 'Académico do Norte',
  'FC Porto Sul', 'Vitória da Serra', 'Estrela da Ribeira', 'Lusitano Falcão', 'CF Monte Alto', 'Olímpico das Marés',
  'Sporting de Vila Nova', 'União da Lagoa', 'Desportivo das Pedras', 'Atlético da Planície', 'FC Carvalhal', 'Real da Ponte',
  'Académico Vale Verde', 'CF Oliveiras', 'Estrela do Penedo', 'União Alvorada', 'FC Cascata', 'Sporting da Figueira',
  'Desportivo Horizonte', 'Atlético do Ilhéu', 'CF Trigal', 'Real Bastião', 'União Nascente', 'FC da Colina',
  'Académico Pinhal', 'Lusitano do Cais', 'Estrela da Várzea', 'Olímpico Sobreiro', 'Sporting do Moinho', 'CF Barrocal'
];
const COLORS = ['#d7263d', '#1b6ef3', '#0f9d58', '#f4b400', '#7b2cbf', '#111827', '#f8fafc', '#f97316', '#0891b2', '#831843', '#14532d', '#1e3a8a'];
const FIRST = 'Rui João Tiago Nuno Diogo André Miguel Pedro Hugo Bruno Fábio Luís Rafael Gonçalo Vasco Iván Marco Leo Duarte Afonso Simão Tomás Renato Sérgio Caio Murilo Enzo Mateus Ismael Yuri'.split(' ');
const LAST = 'Silva Costa Santos Ferreira Pereira Rocha Lopes Gomes Martins Sousa Ramos Neves Pinto Moura Vidal Serra Fonte Braga Correia Teixeira Mendes Barros Cunha Faria Leal Nogueira Pacheco Quental Seabra Valente'.split(' ');

let S = null, tab = 'jogo', view = { div: 2, pos: 3 }, root = null, sheet = null;

const rnd = n => Math.random() * n | 0;
const pick = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const money = v => (v < 0 ? '-' : '') + (Math.abs(v) >= 1 ? Math.abs(v).toFixed(2) + ' M€' : Math.round(Math.abs(v) * 1000) + ' m€');
const round2 = v => Math.round(v * 100) / 100;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const value = p => round2(Math.max(0.05, 0.1 * 1.17 ** (p.ovr - 55) * (p.age <= 23 ? 1.35 : p.age >= 33 ? 0.45 : p.age >= 30 ? 0.75 : 1)));
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;

/* ---------- criação ---------- */
function newPlayer(pos, base, age) {
  return { id: ++S.seq, name: pick(FIRST)[0] + '. ' + pick(LAST), pos, age: age || 18 + rnd(16), ovr: clamp(base - 6 + rnd(13), 45, 92), skin: rnd(6) };
}
function newCareer(name) {
  S = { v: 1, seq: 0, year: 2027, round: 0, me: 24, money: 2, log: [], offers: [], history: [], clubs: [], fx: [], xi: [] };
  S.clubs = CLUBS.map((n, i) => ({ id: i, name: n, div: i / PER_DIV | 0, color: COLORS[(i * 5 + (i / 12 | 0)) % COLORS.length], budget: 0, players: [] }));
  for (const c of S.clubs) {
    c.budget = [12, 4, 1.5][c.div];
    SQUAD.forEach((n, pos) => { for (let i = 0; i < n; i++) c.players.push(newPlayer(pos, BASE[c.div])); });
  }
  if (name) me().name = name.slice(0, 24);
  S.xi = bestXI(me());
  startSeason();
}
function fixtures(ids) {
  const a = [...ids], half = [];
  for (let r = 0; r < a.length - 1; r++) {
    half.push(Array.from({ length: a.length / 2 }, (_, i) => {
      const m = [a[i], a[a.length - 1 - i]];
      return (r + i) % 2 ? m.reverse() : m;
    }));
    a.splice(1, 0, a.pop());
  }
  return half.concat(half.map(r => r.map(([h, v]) => [v, h])));
}
function startSeason() {
  S.round = 0; S.offers = [];
  for (const c of S.clubs) { c.st = { j: 0, v: 0, e: 0, d: 0, gm: 0, gs: 0, p: 0 }; c.talks = {}; }
  for (const p of allPlayers()) { p.talks = 0; p.listed = p.listed || false; }
  S.fx = [0, 1, 2].map(d => fixtures(S.clubs.filter(c => c.div === d).map(c => c.id).sort(() => Math.random() - 0.5)));
  botMarket();
  save();
}

/* ---------- consultas ---------- */
const me = () => S.clubs[S.me];
const allPlayers = () => S.clubs.flatMap(c => c.players);
const find = id => { for (const c of S.clubs) { const p = c.players.find(x => x.id === id); if (p) return [c, p]; } return []; };
const windowOpen = () => S.round < 4 || (S.round >= 11 && S.round < 14);
const table = d => S.clubs.filter(c => c.div === d).sort((a, b) => b.st.p - a.st.p || (b.st.gm - b.st.gs) - (a.st.gm - a.st.gs) || b.st.gm - a.st.gm || a.id - b.id);
const myMatch = () => S.round < ROUNDS ? S.fx[me().div][S.round].find(m => m.includes(S.me)) : null;
const slotRating = (p, slot) => p.ovr - (p.pos === SLOTS[slot] ? 0 : (p.pos === 0 || SLOTS[slot] === 0) ? 35 : 7);
function bestXI(club) {
  const free = [...club.players], xi = new Array(11);
  SLOTS.map((_, i) => i).forEach(i => {
    free.sort((a, b) => slotRating(b, i) - slotRating(a, i));
    xi[i] = free.shift()?.id;
  });
  return xi;
}
function lineup(club) {
  if (club.id !== S.me) return bestXI(club).map(id => club.players.find(p => p.id === id));
  const ok = S.xi.length === 11 && new Set(S.xi).size === 11 && S.xi.every(id => club.players.some(p => p.id === id));
  if (!ok) S.xi = bestXI(club);
  return S.xi.map(id => club.players.find(p => p.id === id));
}
const strength = c => avg(lineup(c).map((p, i) => slotRating(p, i)));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não foi possível gravar a carreira.'); } };
const load = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v === 1 ? d : null; } catch (e) { return null; } };
const news = t => { S.log.unshift(t); S.log.length = Math.min(S.log.length, 30); };

/* ---------- mercado ---------- */
// Preço que o clube exige. Os bots não vendem barato: estrelas custam muito mais do que valem.
function askingPrice(club, p) {
  const rank = [...club.players].sort((a, b) => b.ovr - a.ovr).indexOf(p);
  let f = rank < 3 ? 2.6 : rank < 11 ? 1.8 : 1.3;
  if (p.age <= 23) f *= 1.3;
  if (club.div === me().div) f *= 1.2;
  if (club.players.filter(x => x.pos === p.pos).length <= MIN[p.pos]) f *= 1.6;
  f *= 1 + (p.id * 37 % 11) / 100;
  return round2(Math.max(0.1, value(p) * f));
}
function refusal(club, p) {
  const mine = strength(me());
  if (p.ovr > mine + 10) return 'O jogador não quer jogar num clube deste nível.';
  if (club.div < me().div && p.ovr > mine + 4) return 'O jogador não quer descer de divisão.';
  return '';
}
function addYouth(club, pos) {
  while (club.players.filter(p => p.pos === pos).length < MIN[pos]) club.players.push(newPlayer(pos, BASE[club.div] - 5, 17 + rnd(3)));
}
function transfer(p, from, to, fee) {
  from.players.splice(from.players.indexOf(p), 1);
  to.players.push(p);
  p.listed = false;
  p.moved = S.year;
  if (from.id === S.me) S.money = round2(S.money + fee); else from.budget = round2(from.budget + fee);
  if (to.id === S.me) S.money = round2(S.money - fee); else to.budget = round2(Math.max(0, to.budget - fee));
  S.offers = S.offers.filter(o => o.player !== p.id);
  S.xi = S.xi.filter(id => me().players.some(x => x.id === id));
  if (from.id !== S.me) addYouth(from, p.pos);
}
function makeOffer(id, offer) {
  const [club, p] = find(id);
  if (!p || club.id === S.me) return { msg: 'Jogador indisponível.' };
  if (!windowOpen()) return { msg: 'O mercado está fechado.' };
  if (me().players.length >= MAX_SQUAD) return { msg: 'Plantel cheio (' + MAX_SQUAD + ').' };
  const no = refusal(club, p);
  if (no) return { msg: no };
  if (p.talks >= 3) return { msg: club.name + ' encerrou as negociações até à próxima época.' };
  if (!(offer > 0)) return { msg: 'Indica um valor.' };
  if (offer > S.money) return { msg: 'Não tens esse dinheiro.' };
  const ask = askingPrice(club, p);
  if (offer >= ask) {
    transfer(p, club, me(), offer);
    news('✍️ Contrataste ' + p.name + ' (' + p.ovr + ') ao ' + club.name + ' por ' + money(offer) + '.');
    save();
    return { done: true, msg: 'Negócio fechado! ' + p.name + ' é teu.' };
  }
  let msg;
  if (offer >= ask * 0.85) { p.talks += 1; msg = club.name + ' quer ' + money(ask) + '. Nem menos um cêntimo.'; }
  else if (offer >= ask * 0.6) { p.talks += 1; msg = 'Recusado. A proposta fica muito longe do que pedem.'; }
  else { p.talks += 2; msg = 'O ' + club.name + ' sentiu-se insultado com essa proposta.'; }
  save();
  return { msg: msg + (p.talks >= 3 ? ' Negociações encerradas.' : ' Tentativas restantes: ' + (3 - p.talks) + '.') };
}
const canSell = p => me().players.length > 16 && me().players.filter(x => x.pos === p.pos).length > MIN[p.pos];
function incomingOffers() {
  S.offers = [];
  if (!windowOpen()) return;
  for (const p of me().players) {
    if (!(p.listed ? Math.random() < 0.85 : Math.random() < 0.025)) continue;
    const worth = value(p);
    const buyers = S.clubs.filter(c => c.id !== S.me && c.budget >= worth * 0.7 && BASE[c.div] <= p.ovr + 6 && BASE[c.div] >= p.ovr - 14);
    if (!buyers.length) continue;
    const c = pick(buyers);
    const fee = round2(Math.min(c.budget, worth * (p.listed ? 0.75 + Math.random() * 0.3 : 1.1 + Math.random() * 0.5)));
    S.offers.push({ player: p.id, club: c.id, fee, asked: false });
  }
}
function botMarket() {
  if (!S.fx.length) return;
  for (let n = 0; n < 8; n++) {
    const buyer = pick(S.clubs.filter(c => c.id !== S.me));
    const weakest = [...lineup(buyer)].sort((a, b) => a.ovr - b.ovr)[0];
    const targets = S.clubs.filter(c => c.id !== S.me && c !== buyer && c.div >= buyer.div)
      .flatMap(c => c.players.filter(p => p.moved !== S.year && p.pos === weakest.pos && p.ovr > weakest.ovr + 2 && value(p) * 1.5 <= buyer.budget).map(p => [c, p]));
    if (!targets.length || buyer.players.length >= MAX_SQUAD) continue;
    const [seller, p] = pick(targets);
    const fee = round2(value(p) * 1.5);
    transfer(p, seller, buyer, fee);
    if (seller.div === me().div || buyer.div === me().div) news('🔁 ' + p.name + ': ' + seller.name + ' → ' + buyer.name + ' (' + money(fee) + ')');
  }
}

/* ---------- jornadas ---------- */
function goals(l) { let k = -1, p = 1; const L = Math.exp(-l); do { k++; p *= Math.random(); } while (p > L); return k; }
function record(c, f, a) {
  const s = c.st; s.j++; s.gm += f; s.gs += a;
  if (f > a) { s.v++; s.p += 3; } else if (f === a) { s.e++; s.p++; } else s.d++;
}
// mine = [golos do teu clube, golos do adversário] quando o jogo foi jogado
function playRound(mine) {
  if (S.round >= ROUNDS) return null;
  let summary = null;
  for (const div of S.fx) for (const [h, v] of div[S.round]) {
    const H = S.clubs[h], V = S.clubs[v], diff = (strength(H) + 1.5 - strength(V)) / 12;
    let a = goals(1.35 * Math.exp(diff)), b = goals(1.35 * Math.exp(-diff));
    const isMine = h === S.me || v === S.me;
    if (isMine && mine) [a, b] = h === S.me ? mine : [mine[1], mine[0]];
    record(H, a, b); record(V, b, a);
    if (!isMine) continue;
    const f = h === S.me ? a : b, g = h === S.me ? b : a;
    const gate = [1.5, 0.5, 0.18][me().div] * (h === S.me ? 1.25 : 0.85) * (f > g ? 1.4 : f === g ? 1.1 : 0.9);
    const wages = me().players.reduce((s, p) => s + value(p) * 0.015, 0);
    S.money = round2(S.money + gate - wages);
    news('J' + (S.round + 1) + ': ' + H.name + ' ' + a + '-' + b + ' ' + V.name + ' · receita ' + money(gate) + ', salários ' + money(wages));
    summary = { for: f, against: g, gate };
  }
  S.round++;
  if (S.round === 11) botMarket();
  incomingOffers();
  if (S.offers.length) news('📨 Tens ' + S.offers.length + ' proposta(s) pelos teus jogadores.');
  save();
  return summary;
}
const objective = d => [8, 6, 3][d];
function endSeason() {
  const T = [0, 1, 2].map(table), old = me().div, pos = T[old].indexOf(me()) + 1;
  const mult = [6, 2.5, 1][old];
  let prize = mult * (pos === 1 ? 2 : pos === 2 ? 1.5 : pos === 3 ? 1.1 : pos <= 6 ? 0.6 : 0.3);
  if (pos <= objective(old)) prize += mult * 0.5;
  S.money = round2(S.money + prize);
  for (let d = 0; d < 2; d++) {
    T[d].slice(-3).forEach(c => { c.div = d + 1; });
    T[d + 1].slice(0, 3).forEach(c => { c.div = d; });
  }
  const moved = me().div < old ? 'SUBIDA à ' + (me().div + 1) + 'ª Divisão! 🎉' : me().div > old ? 'Descida à ' + (me().div + 1) + 'ª Divisão.' : old === 0 && pos === 1 ? 'CAMPEÃO NACIONAL! 🏆' : 'Continuas na ' + (old + 1) + 'ª Divisão.';
  S.history.unshift({ year: S.year, div: old, pos, champion: T[0][0].name });
  news('Época ' + S.year + ': ' + pos + 'º lugar, prémio ' + money(prize) + '. ' + moved);
  const retired = [];
  for (const c of S.clubs) {
    for (const p of [...c.players]) {
      p.age++;
      const d = p.age <= 23 ? 1 + rnd(4) : p.age <= 29 ? rnd(4) - 1 : p.age <= 32 ? -rnd(3) : -1 - rnd(4);
      p.ovr = clamp(p.ovr + d, 45, 92);
      if (p.age >= 36) {
        c.players[c.players.indexOf(p)] = newPlayer(p.pos, BASE[c.div] - 3, 17 + rnd(3));
        if (c.id === S.me) retired.push(p.name);
      }
    }
    if (c.id === S.me) continue;
    c.budget = round2(Math.min(c.budget * 0.5 + [10, 3.5, 1.2][c.div], [30, 12, 5][c.div]));
    // os clubes reforçam-se para manter o nível da divisão onde estão
    for (let i = 0; i < 4; i++) {
      if (avg(bestXI(c).map(id => c.players.find(p => p.id === id).ovr)) >= BASE[c.div]) break;
      const w = [...c.players].sort((a, b) => a.ovr - b.ovr)[0];
      c.players[c.players.indexOf(w)] = newPlayer(w.pos, BASE[c.div] + 5, 21 + rnd(8));
    }
    while (c.players.length > 22) c.players.splice(c.players.indexOf([...c.players].sort((a, b) => a.ovr - b.ovr).find(p => c.players.filter(x => x.pos === p.pos).length > MIN[p.pos])), 1);
  }
  if (retired.length) news('👋 Reformaram-se: ' + retired.join(', ') + '.');
  S.xi = S.xi.filter(id => me().players.some(p => p.id === id));
  S.year++;
  startSeason();
  return moved;
}

/* ---------- ligação ao motor 3D ---------- */
const hex = c => parseInt(c.slice(1), 16);
const light = c => { const n = hex(c); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
function card(p, slot) {
  const o = clamp(slotRating(p, slot), 40, 94), k = p.pos;
  const d = [[-18, -30, -12, -18, 0, 0], [0, -20, -4, -8, 4, 2], [0, -5, 4, 3, -5, -3], [4, 4, -5, 3, -30, -2]][k];
  return { name: p.name, number: 0, pos: ['GK', 'CB', 'CM', 'ST'][k], ovr: o, stats: d.map(x => clamp(o + x, 25, 96)), skin: p.skin, id: p.id };
}
const NUMBERS = [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7];
function engineTeam(club, change) {
  const color = change ? (light(club.color) < 0.5 ? '#f4f4f0' : '#1a2030') : club.color;
  const second = light(color) < 0.5 ? '#ffffff' : '#111827';
  const players = lineup(club).map((p, i) => Object.assign(card(p, i), { number: NUMBERS[i] }));
  return {
    id: 'career-' + club.id, name: club.name, short: club.name.split(' ').pop().slice(0, 3).toUpperCase(),
    primary: hex(color), secondary: hex(second), stripe: hex(second), socks: hex(color), keeper: 0xf2c14e,
    pattern: change ? 0 : club.id % 3, numberColor: hex(second), ui: light(color) < 0.25 ? '#7dd3fc' : color,
    players, squad: players.map(p => [p.number, p.name]), voices: players.map(() => null), bench: []
  };
}
const clash = (a, b) => { const x = hex(a), y = hex(b); return Math.hypot((x >> 16) - (y >> 16), (x >> 8 & 255) - (y >> 8 & 255), (x & 255) - (y & 255)) < 130; };

const Career = {
  active: false, inMatch: false, open: false, subs: 0, used: [],
  locked() { return this.inMatch || this.open; },
  kickoff() {
    const G = window.NovaGame, m = myMatch();
    if (!m) return;
    if (!G?.Ki?.ready) return toast('Os jogadores 3D ainda estão a carregar. Tenta daqui a uns segundos.');
    const opp = S.clubs[m[0] === S.me ? m[1] : m[0]];
    this.active = true; this.subs = 0; this.used = [];
    hide();
    // no motor, o jogador humano é sempre a equipa "home"
    G.setTeams(engineTeam(me()), engineTeam(opp, clash(me().color, opp.color)));
    G.xt.setCompetition('CARREIRA · ' + (me().div + 1) + 'ª DIV');
    const q = G.xt.root.querySelector('[data-quit-label]');
    if (q) q.textContent = 'DESISTIR (0-3)';
    G.St.setDifficulty(DIFF[me().div]);
    G.play();
    this.inMatch = true;
    G.St.autoplay = false;
    G.xt.root.classList.remove('is-spectator');
  },
  fulltime(St) {
    if (!this.inMatch) return {};
    this.inMatch = false;
    const { home, away } = St.state.score;
    playRound([home, away]);
    return { callout: home > away ? 'VITÓRIA! +3 PONTOS' : home === away ? 'EMPATE · +1 PONTO' : 'DERROTA' };
  },
  leave() {
    if (!this.active) return;
    if (this.inMatch) { this.inMatch = false; playRound([0, 3]); news('Abandonaste o jogo: derrota por 0-3.'); save(); }
    this.active = false;
    const G = window.NovaGame;
    G.xt.setCompetition('');
    G.St.setDifficulty(G.xt.getSettings?.().difficulty || 'normal');
    setTimeout(show, 0);
  },
  substitute(slot, id) {
    const G = window.NovaGame, St = G.St, p = me().players.find(x => x.id === id);
    if (!p || this.subs >= 5 || this.used.includes(id)) return false;
    const T = St.teams.home, o = St._teamPlayers.home[slot];
    if (T.players.some(x => x.id === id)) return false;
    this.used.push(T.players[slot].id); this.subs++;
    const c = Object.assign(card(p, slot), { number: 12 + this.subs });
    T.players[slot] = c; T.squad[slot] = [c.number, c.name];
    o.name = c.name; o.number = c.number; o.voice = c.name.toLowerCase();
    St._applyRatings(o, T);
    o.stamina = 1; o.yellow = 0;
    G.Ki.refreshKits();
    return true;
  },
  // só para testes
  _api: { state: () => S, newCareer, playRound, endSeason, makeOffer, askingPrice, table, windowOpen, strength: () => strength(me()) }
};
window.NovaCareer = Career;

/* ---------- interface ---------- */
const CSS = `
#career{position:fixed;inset:0;z-index:1000;overflow:auto;background:radial-gradient(circle at 50% 0,#12406a,#060d18 65%);color:#eef5ff;font:14px system-ui,sans-serif;-webkit-overflow-scrolling:touch;touch-action:pan-y}
#career *,#career-sheet *{box-sizing:border-box}
#career .wrap{max-width:640px;margin:0 auto;padding:calc(12px + env(safe-area-inset-top)) 12px 100px}
#career button,#career select,#career input,#career-sheet button,#career-sheet input{font:600 13px system-ui,sans-serif;color:#fff;background:#1b3556;border:0;border-radius:12px;padding:10px 12px;cursor:pointer}
#career .go,#career-sheet .go{display:block;width:100%;margin:8px 0;padding:15px;font-size:16px;background:linear-gradient(135deg,#12b877,#08808a)}
#career .card,#career-sheet .card{background:#0e1f35ee;border:1px solid #25466b;border-radius:16px;padding:12px;margin:10px 0}
#career .row,#career-sheet .row{display:flex;align-items:center;gap:8px}
#career .g,#career-sheet .g{flex:1;min-width:0}
#career small,#career-sheet small{color:#8fabc9}
#career h2,#career h3,#career-sheet h3{margin:4px 0}
#career .ovr,#career-sheet .ovr{background:#f5c542;color:#14210f;border-radius:8px;padding:5px 7px;font-weight:800}
#career .dot{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid #fff8}
#career table{width:100%;border-collapse:collapse;font-size:13px}
#career td,#career th{padding:7px 3px;border-bottom:1px solid #1d3654;text-align:right}
#career td:nth-child(2),#career th:nth-child(2){text-align:left}
#career tr.me{background:#14483a}
#career tr.up td:first-child{border-left:3px solid #19d38a}
#career tr.down td:first-child{border-left:3px solid #ff5a5a}
#career nav{position:fixed;left:0;right:0;bottom:0;display:flex;background:#08111f;border-top:1px solid #25466b;padding:8px 6px calc(8px + env(safe-area-inset-bottom))}
#career nav button{flex:1;background:none;color:#8fabc9}
#career nav button.on{background:#12293f;color:#19d38a}
#career-sheet{position:fixed;inset:0;z-index:1100;background:#000b;display:flex;align-items:flex-end;justify-content:center;color:#eef5ff;font:14px system-ui,sans-serif;touch-action:pan-y}
#career-sheet>div{width:100%;max-width:640px;max-height:88vh;overflow:auto;background:#0b1a2e;border-radius:20px 20px 0 0;padding:14px}
#career-toast{position:fixed;left:12px;right:12px;bottom:90px;z-index:1200;background:#f5c542;color:#14210f;border-radius:12px;padding:12px;font:600 14px system-ui;text-align:center}
.career-entry{width:100%;margin:8px 0;padding:14px;border:0;border-radius:12px;background:linear-gradient(135deg,#12b877,#08808a);color:#fff;font:800 15px system-ui;letter-spacing:.08em;cursor:pointer}
`;
function toast(t) {
  document.getElementById('career-toast')?.remove();
  const d = document.createElement('div');
  d.id = 'career-toast'; d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3500);
}
const closeSheet = () => { sheet?.remove(); sheet = null; };
function openSheet(html) {
  closeSheet();
  sheet = document.createElement('div');
  sheet.id = 'career-sheet';
  sheet.innerHTML = '<div>' + html + '<button class="go" data-c="close">Fechar</button></div>';
  sheet.addEventListener('click', onClick);
  document.body.appendChild(sheet);
}
function show() {
  Career.open = true;
  S = S || load();
  if (!root) {
    root = document.createElement('div');
    root.id = 'career';
    root.addEventListener('click', onClick);
    root.addEventListener('change', e => { const k = e.target.dataset.f; if (k) { view[k] = +e.target.value; draw(); } });
    document.body.appendChild(root);
  }
  root.hidden = false; root.style.display = '';
  if (S) view.div = me().div;
  draw();
}
function hide() { Career.open = false; closeSheet(); if (root) root.style.display = 'none'; }
const btn = (c, label, extra = '') => '<button data-c="' + c + '" ' + extra + '>' + label + '</button>';
const row = (p, sub, right) => '<div class="card row"><span class="ovr">' + p.ovr + '</span><div class="g"><b>' + esc(p.name) + '</b><br><small>' + POS[p.pos] + ' · ' + p.age + ' anos · ' + sub + '</small></div>' + right + '</div>';
const dot = c => '<span class="dot" style="background:' + c.color + '"></span>';

function draw() {
  if (!root || !Career.open) return;
  const top = root.scrollTop;
  if (!S) {
    root.innerHTML = '<div class="wrap"><div class="card" style="text-align:center"><h2>MODO CARREIRA</h2><p>3 divisões de 12 clubes. Começas na 3ª.<br>Sobem os 3 primeiros, descem os 3 últimos.</p><input id="career-name" maxlength="24" placeholder="Nome do teu clube" style="width:100%">' + btn('new', 'Começar carreira', 'class="go"') + btn('back', 'Voltar') + '</div></div>';
    return;
  }
  const c = me(), pos = table(c.div).indexOf(c) + 1;
  let h = '<div class="card row">' + dot(c) + '<div class="g"><h3>' + esc(c.name) + '</h3><small>' + S.year + ' · ' + (c.div + 1) + 'ª Divisão · ' + pos + 'º · Força ' + strength(c).toFixed(0) + '</small></div><div style="text-align:right"><b>' + money(S.money) + '</b><br><small>Mercado ' + (windowOpen() ? 'aberto' : 'fechado') + '</small></div></div>';
  if (tab === 'jogo') {
    const m = myMatch();
    if (m) {
      const H = S.clubs[m[0]], A = S.clubs[m[1]];
      h += '<div class="card" style="text-align:center"><small>Jornada ' + (S.round + 1) + ' de ' + ROUNDS + ' · ' + (m[0] === S.me ? 'Em casa' : 'Fora') + '</small><h3>' + dot(H) + ' ' + esc(H.name) + '</h3><small>vs</small><h3>' + dot(A) + ' ' + esc(A.name) + '</h3><small>Força ' + strength(H).toFixed(0) + ' · ' + strength(A).toFixed(0) + '</small>' + btn('kick', 'JOGAR', 'class="go"') + btn('sim', 'Simular') + '</div>';
    } else h += '<div class="card" style="text-align:center"><h3>Época terminada</h3><p>Ficaste em ' + pos + 'º lugar.</p>' + btn('end', 'Fechar época', 'class="go"') + '</div>';
    for (const o of S.offers) {
      const p = c.players.find(x => x.id === o.player);
      if (!p) continue;
      h += '<div class="card"><b>' + esc(S.clubs[o.club].name) + '</b> oferece <b>' + money(o.fee) + '</b> por ' + esc(p.name) + ' (' + p.ovr + ', vale ' + money(value(p)) + ')<div class="row" style="margin-top:8px">' + btn('accept', 'Aceitar', 'data-id="' + p.id + '"') + (o.asked ? '' : btn('more', 'Pedir mais', 'data-id="' + p.id + '"')) + btn('reject', 'Recusar', 'data-id="' + p.id + '"') + '</div></div>';
    }
    h += '<div class="card"><small>Objetivo da direção: ficar nos ' + objective(c.div) + ' primeiros</small></div><div class="card"><h3>Notícias</h3>' + (S.log.slice(0, 8).map(esc).join('<br>') || 'Boa sorte, mister.') + '</div>';
    if (S.history.length) h += '<div class="card"><h3>Histórico</h3>' + S.history.map(x => x.year + ': ' + x.pos + 'º na ' + (x.div + 1) + 'ª Divisão · campeão ' + esc(x.champion)).join('<br>') + '</div>';
    h += btn('back', 'Menu do jogo') + ' ' + btn('reset', 'Apagar carreira');
  }
  if (tab === 'liga') {
    h += '<select data-f="div">' + [0, 1, 2].map(d => '<option value="' + d + '"' + (d === view.div ? ' selected' : '') + '>' + (d + 1) + 'ª Divisão</option>').join('') + '</select><div class="card"><table><tr><th>#<th>Clube<th>J<th>V<th>E<th>D<th>DG<th>P</tr>' +
      table(view.div).map((t, i) => '<tr class="' + (t.id === S.me ? 'me ' : '') + (i < 3 && view.div > 0 ? 'up' : i >= PER_DIV - 3 && view.div < 2 ? 'down' : '') + '"><td>' + (i + 1) + '<td>' + esc(t.name) + '<td>' + t.st.j + '<td>' + t.st.v + '<td>' + t.st.e + '<td>' + t.st.d + '<td>' + (t.st.gm - t.st.gs) + '<td><b>' + t.st.p + '</b></tr>').join('') +
      '</table></div><small>Verde: zona de subida · Vermelho: zona de descida</small>';
  }
  if (tab === 'plantel') {
    const xi = lineup(c);
    h += '<div class="row">' + btn('auto', 'Melhor onze') + '<small class="g">Toca num titular para o trocar.</small></div>';
    h += xi.map((p, i) => row(p, '<b>' + SLOT_NAMES[i] + '</b>' + (p.pos !== SLOTS[i] ? ' ⚠️ fora de posição' : '') + ' · ' + money(value(p)), btn('slot', 'Trocar', 'data-id="' + i + '"') + btn('player', '⋯', 'data-id="' + p.id + '"'))).join('');
    h += '<h3>Suplentes (' + (c.players.length - 11) + ')</h3>' + c.players.filter(p => !xi.includes(p)).sort((a, b) => a.pos - b.pos || b.ovr - a.ovr).map(p => row(p, money(value(p)) + (p.listed ? ' · À VENDA' : ''), btn('player', '⋯', 'data-id="' + p.id + '"'))).join('');
  }
  if (tab === 'mercado') {
    h += '<div class="row"><select data-f="pos">' + POS.map((n, i) => '<option value="' + i + '"' + (i === view.pos ? ' selected' : '') + '>' + n + '</option>').join('') + '</select><select data-f="div">' + [0, 1, 2].map(d => '<option value="' + d + '"' + (d === view.div ? ' selected' : '') + '>' + (d + 1) + 'ª Divisão</option>').join('') + '</select></div>';
    if (!windowOpen()) h += '<div class="card">Mercado fechado. Abre nas jornadas 1-4 e 12-14.</div>';
    h += S.clubs.filter(t => t.id !== S.me && t.div === view.div).flatMap(t => t.players.filter(p => p.pos === view.pos).map(p => [t, p]))
      .sort((a, b) => b[1].ovr - a[1].ovr).slice(0, 40)
      .map(([t, p]) => row(p, esc(t.name) + ' · vale ' + money(value(p)), btn('talk', 'Negociar', 'data-id="' + p.id + '"'))).join('');
  }
  root.innerHTML = '<div class="wrap">' + h + '</div><nav>' + [['jogo', 'JOGO'], ['liga', 'LIGA'], ['plantel', 'PLANTEL'], ['mercado', 'MERCADO']].map(([k, n]) => btn('tab', n, 'data-id="' + k + '"' + (k === tab ? ' class="on"' : ''))).join('') + '</nav>';
  root.scrollTop = top;
}

let offerValue = 0;
function talkSheet(id, msg) {
  const [club, p] = find(id);
  openSheet('<h3>' + esc(p.name) + ' · ' + p.ovr + '</h3><small>' + POS[p.pos] + ' · ' + p.age + ' anos · ' + esc(club.name) + '</small><p>Valor de mercado: <b>' + money(value(p)) + '</b><br>Tens: <b>' + money(S.money) + '</b></p>' +
    (msg ? '<div class="card">' + esc(msg) + '</div>' : '') +
    '<div class="row">' + btn('step', '−', 'data-id="-1"') + '<input id="career-offer" class="g" type="number" inputmode="decimal" step="0.05" min="0" value="' + offerValue + '">' + btn('step', '+', 'data-id="1"') + '</div><small>Valores em milhões de euros.</small>' + btn('offer', 'Fazer proposta', 'class="go" data-id="' + id + '"'));
}
function subsSheet(slot) {
  const T = window.NovaGame.St.teams.home, on = T.players;
  if (slot == null) {
    openSheet('<h3>Substituições ' + Career.subs + '/5</h3><p>Quem sai?</p>' + on.map((p, i) => '<div class="card row"><span class="ovr">' + p.ovr + '</span><div class="g"><b>' + esc(p.name) + '</b><br><small>' + SLOT_NAMES[i] + ' · energia ' + Math.round(window.NovaGame.St._teamPlayers.home[i].stamina * 100) + '%</small></div>' + (Career.subs < 5 ? btn('subout', 'Sai', 'data-id="' + i + '"') : '') + '</div>').join(''));
  } else {
    const bench = me().players.filter(p => !on.some(x => x.id === p.id) && !Career.used.includes(p.id) && (p.pos === 0) === (slot === 0)).sort((a, b) => slotRating(b, slot) - slotRating(a, slot));
    openSheet('<h3>Sai ' + esc(on[slot].name) + '</h3><p>Quem entra?</p>' + (bench.map(p => row(p, 'nesta posição: ' + slotRating(p, slot), btn('subin', 'Entra', 'data-id="' + p.id + '" data-slot="' + slot + '"'))).join('') || '<p>Sem suplentes disponíveis.</p>'));
  }
}

function onClick(e) {
  if (e.target === sheet) return closeSheet();
  const b = e.target.closest('[data-c]');
  if (!b) return;
  e.stopPropagation();
  const c = b.dataset.c, id = b.dataset.id, n = +id;
  if (c === 'close') return closeSheet();
  if (c === 'back') return hide();
  if (c === 'new') { newCareer(document.getElementById('career-name').value.trim()); view.div = 2; tab = 'jogo'; }
  else if (c === 'tab') { tab = id; if (id === 'liga' || id === 'mercado') view.div = me().div; root.scrollTop = 0; }
  else if (c === 'kick') return Career.kickoff();
  else if (c === 'sim') { const r = playRound(); if (r) toast('Resultado: ' + r.for + '-' + r.against); }
  else if (c === 'end') toast(endSeason());
  else if (c === 'reset') { if (!confirm('Apagar a carreira? Não dá para recuperar.')) return; S = null; try { localStorage.removeItem(KEY); } catch (x) { /* sem armazenamento */ } }
  else if (c === 'auto') { S.xi = bestXI(me()); save(); }
  else if (c === 'slot') {
    const out = lineup(me())[n];
    return openSheet('<h3>' + SLOT_NAMES[n] + ': ' + esc(out.name) + '</h3><p>Escolhe quem joga aqui.</p>' + [...me().players].filter(p => p !== out).sort((a, b) => slotRating(b, n) - slotRating(a, n)).map(p => row(p, (S.xi.includes(p.id) ? 'titular' : 'suplente') + ' · nesta posição: ' + slotRating(p, n), btn('put', 'Escolher', 'data-id="' + p.id + '" data-slot="' + n + '"'))).join(''));
  }
  else if (c === 'put') {
    const slot = +b.dataset.slot, at = S.xi.indexOf(n);
    if (at >= 0) S.xi[at] = S.xi[slot];
    S.xi[slot] = n; save(); closeSheet();
  }
  else if (c === 'player') {
    const p = me().players.find(x => x.id === n);
    return openSheet('<h3>' + esc(p.name) + ' · ' + p.ovr + '</h3><p>' + POS[p.pos] + ' · ' + p.age + ' anos · vale ' + money(value(p)) + '</p>' + btn('list', p.listed ? 'Retirar da lista de venda' : 'Pôr à venda', 'class="go" data-id="' + n + '"') + '<small>As propostas chegam depois de cada jornada com o mercado aberto.</small>');
  }
  else if (c === 'list') {
    const p = me().players.find(x => x.id === n);
    if (!p.listed && !canSell(p)) return toast('Plantel demasiado curto para venderes este jogador.');
    p.listed = !p.listed;
    if (p.listed && windowOpen()) incomingOffers();
    save(); closeSheet();
    if (p.listed) toast(windowOpen() ? 'Jogador à venda. Vê as propostas no separador JOGO.' : 'À venda: as propostas chegam quando o mercado abrir.');
  }
  else if (c === 'accept' || c === 'reject' || c === 'more') {
    const o = S.offers.find(x => x.player === n), p = me().players.find(x => x.id === n);
    if (!o || !p) return;
    const club = S.clubs[o.club];
    if (c === 'reject') S.offers = S.offers.filter(x => x !== o);
    else if (c === 'more') {
      const want = round2(o.fee * 1.25);
      o.asked = true;
      if (want <= club.budget && want <= value(p) * 1.35 && Math.random() < 0.6) { o.fee = want; toast(club.name + ' subiu para ' + money(want) + '.'); }
      else { S.offers = S.offers.filter(x => x !== o); toast(club.name + ' desistiu do negócio.'); }
    } else {
      if (!windowOpen()) return toast('O mercado está fechado.');
      if (!canSell(p)) return toast('Plantel demasiado curto nessa posição.');
      transfer(p, me(), club, o.fee);
      news('💰 Vendeste ' + p.name + ' ao ' + club.name + ' por ' + money(o.fee) + '.');
    }
    save();
  }
  else if (c === 'talk') { const [, p] = find(n); offerValue = value(p); return talkSheet(n); }
  else if (c === 'step') { const i = document.getElementById('career-offer'); i.value = Math.max(0, round2(+i.value + n * Math.max(0.05, round2(+i.value * 0.1)))); offerValue = +i.value; return; }
  else if (c === 'offer') {
    offerValue = +String(document.getElementById('career-offer').value).replace(',', '.');
    const r = makeOffer(n, offerValue);
    if (r.done) { closeSheet(); toast(r.msg); } else return talkSheet(n, r.msg);
  }
  else if (c === 'subout') return subsSheet(n);
  else if (c === 'subin') { if (Career.substitute(+b.dataset.slot, n)) toast('Substituição feita.'); return subsSheet(); }
  draw();
}

/* botões dentro do jogo: menu principal e pausa */
function mount() {
  const x = window.NovaGame?.xt?.root;
  const play = x?.querySelector('[data-action="play"]');
  if (!play) return setTimeout(mount, 200);
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const enter = document.createElement('button');
  enter.type = 'button'; enter.className = 'career-entry'; enter.textContent = 'MODO CARREIRA';
  enter.addEventListener('click', e => { e.stopPropagation(); show(); });
  play.parentNode.insertBefore(enter, play);
  const quit = x.querySelector('.pause-nav [data-action="quit"]');
  if (quit) {
    const s = document.createElement('button');
    s.type = 'button'; s.className = 'nav-button career-subs'; s.textContent = 'SUBSTITUIÇÕES';
    s.style.display = 'none';
    s.addEventListener('click', e => { e.stopPropagation(); subsSheet(); });
    quit.parentNode.insertBefore(s, quit);
    new MutationObserver(() => {
      s.style.display = Career.active ? '' : 'none';
      if (window.NovaGame.phase !== 'paused' && !Career.open) closeSheet();
    }).observe(quit.closest('[data-overlay="pause"]'), { attributes: true, attributeFilter: ['hidden'] });
  }
}
window.addEventListener('DOMContentLoaded', mount);
})();
