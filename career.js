(() => {
  'use strict';

  const SAVE_KEY = 'nova-career-save-v2';
  const ENGINE_READY_TIMEOUT_MS = 18000;
  const POSITIONS = ['GR', 'DEF', 'MED', 'AVA'];
  const ENGINE_POS = { GR: 'GK', DEF: 'CB', MED: 'CM', AVA: 'ST' };
  const STARTER_POS = ['GR', 'DEF', 'DEF', 'DEF', 'DEF', 'MED', 'MED', 'MED', 'MED', 'AVA', 'AVA'];
  const RESERVE_POS = ['GR', 'DEF', 'DEF', 'MED', 'MED', 'AVA', 'AVA'];
  const DIVISION_NAMES = ['1.ª Divisão', '2.ª Divisão', '3.ª Divisão'];
  const CLUB_NAMES = [
    'Atlético do Norte', 'Sporting da Serra', 'União de Matosinhos', 'Real de Braga',
    'Académica do Vale', 'Desportivo de Faro', 'Vila Nova FC', 'Porto do Sul',
    'Estrela do Minho', 'Marítimo da Costa', 'Oliveirense', 'Leões de Setúbal',
    'Ribeira United', 'Monte Alto', 'Lagoa FC', 'Castelo Branco', 'Serrano Clube',
    'Foz Atlântico', 'Miradouro SC', 'Salinas FC', 'Carvalhal', 'Ponte Nova',
    'Falcões do Norte', 'Vale Verde', 'Marés de Lisboa', 'Penedo Atlético',
    'Alvorada FC', 'Cascata Desportiva', 'Figueira United', 'Horizonte SC',
    'Ilhéu Clube', 'Trigal FC', 'Bastião Atlético', 'Nascente United', 'Colina FC'
  ];
  const FIRST_NAMES = ['Afonso', 'André', 'Bruno', 'Diogo', 'Duarte', 'Fábio', 'Gonçalo', 'Hugo', 'João', 'Leonardo', 'Lourenço', 'Martim', 'Miguel', 'Nuno', 'Pedro', 'Rafael', 'Rodrigo', 'Tomás', 'Vasco', 'Dinis'];
  const LAST_NAMES = ['Almeida', 'Barros', 'Carvalho', 'Costa', 'Esteves', 'Ferreira', 'Gomes', 'Lopes', 'Mendes', 'Monteiro', 'Neves', 'Pereira', 'Ramos', 'Reis', 'Ribeiro', 'Rocha', 'Santos', 'Silva', 'Sousa', 'Teixeira'];
  const KITS = ['#16c7ad', '#f15a72', '#60a5fa', '#eab308', '#a78bfa', '#fb923c', '#2dd4bf', '#f472b6', '#84cc16', '#38bdf8', '#f97316', '#c084fc'];
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const rand = n => Math.floor(Math.random() * n);
  const choose = list => list[rand(list.length)];
  const fmtM = amount => `${Number(amount || 0).toFixed(2)} M€`;
  const shortName = name => name.trim().split(/\s+/).slice(-1)[0].slice(0, 3).toUpperCase();
  let S = null;
  let activeMatch = null;
  let tab = 'central';
  let liveOut = null;
  let careerHost = null;
  let liveButton = null;
  let shell = null;
  let engine = null;

  function randomId(prefix) { return `${prefix}-${Date.now().toString(36)}-${rand(1e9).toString(36)}`; }
  function newPlayer(pos, base, index) {
    const age = index < 11 ? 18 + rand(14) : 18 + rand(16);
    const rating = clamp(base + rand(11) - 5, 45, 91);
    const potential = clamp(rating + (age < 21 ? 7 + rand(12) : age < 25 ? rand(9) : rand(4)), rating, 96);
    return {
      id: randomId('p'), name: `${choose(FIRST_NAMES)} ${choose(LAST_NAMES)}`,
      pos, age, rating, potential, fitness: 92 + rand(9), apps: 0, goals: 0,
      wage: Number((rating * 0.000018).toFixed(4)), value: 0
    };
  }
  function createClub(id, division, name, base, kitIndex, user = false) {
    const squad = [...STARTER_POS, ...RESERVE_POS].map((pos, i) => newPlayer(pos, base + (user ? 1 : 0) + rand(7) - 3, i));
    return {
      id, name, short: shortName(name), division, user, kit: KITS[kitIndex % KITS.length],
      secondary: KITS[(kitIndex + 5) % KITS.length], budget: division === 0 ? 14 + rand(13) : division === 1 ? 7 + rand(7) : 3.4 + rand(4),
      reputation: clamp(86 - division * 12 + rand(12), 25, 99), players: squad,
      stats: blankStats(), morale: 70 + rand(25), transferList: [],
      history: []
    };
  }
  function blankStats() { return { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 }; }
  function makeSchedule(clubs, seed) {
    let list = clubs.map(c => c.id);
    // A stable shuffle prevents every save using the same sequence while keeping a round-robin.
    let r = (seed >>> 0) || 1;
    const random = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const first = [];
    for (let round = 0; round < list.length - 1; round++) {
      const games = [];
      for (let i = 0; i < list.length / 2; i++) {
        let home = list[i], away = list[list.length - 1 - i];
        if ((round + i) % 2) [home, away] = [away, home];
        games.push({ id: `${seed}-${round}-${i}`, home, away, played: false, scoreHome: null, scoreAway: null });
      }
      first.push(games);
      list = [list[0], list[list.length - 1], ...list.slice(1, -1)];
    }
    return first.concat(first.map((games, round) => games.map((game, i) => ({
      id: `${seed}-${round + first.length}-${i}`, home: game.away, away: game.home,
      played: false, scoreHome: null, scoreAway: null
    }))));
  }
  function newCareer(name) {
    const clubs = [];
    for (let i = 0; i < 36; i++) {
      const d = Math.floor(i / 12), isUser = i === 24;
      const clubName = isUser ? name : CLUB_NAMES[i < 24 ? i : i - 1] || `Clube ${i + 1}`;
      clubs.push(createClub(`club-${i}`, d, clubName, [79, 69, 59][d], i, isUser));
    }
    const seed = Date.now() >>> 0;
    S = {
      version: 2, year: 2027, season: 1, round: 0, userClubId: 'club-24', clubs,
      schedule: [], news: [`Bem-vindo ao futebol profissional, mister ${name}.`, 'A direção espera uma época estável e uma boa gestão financeira.'],
      ledger: [], offers: [], negotiations: {}, aiWindows: [], transferWindow: 0,
      matchHistory: [], lastResult: null, seed, totals: { promotions: 0, titles: 0 }
    };
    buildSeason();
    aiTransferWindow(true);
    save();
    tab = 'central';
  }
  function buildSeason() {
    const byDivision = [0, 1, 2].map(d => S.clubs.filter(c => c.division === d));
    const schedules = byDivision.map((clubs, d) => makeSchedule(clubs, (S.seed + S.season * 1009 + d * 7919) >>> 0));
    S.schedule = Array.from({ length: 22 }, (_, round) => schedules.map(x => x[round] || []));
    for (const c of S.clubs) c.stats = blankStats();
    S.round = 0;
    S.aiWindows = [];
    S.offers = [];
    rollUserOffers();
  }
  function save() {
    if (!S) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (err) { toast('Não foi possível guardar a carreira neste dispositivo.', 'error'); }
  }
  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!value || value.version !== 2 || !Array.isArray(value.clubs) || value.clubs.length !== 36) return null;
      for (const club of value.clubs) { club.stats ||= blankStats(); club.players ||= []; club.history ||= []; }
      value.news ||= []; value.ledger ||= []; value.offers ||= []; value.negotiations ||= {}; value.matchHistory ||= [];
      return value;
    } catch { return null; }
  }
  function club(id) { return S.clubs.find(c => c.id === id); }
  function userClub() { return club(S.userClubId); }
  function sortedTable(division) {
    return S.clubs.filter(c => c.division === division).sort((a, b) =>
      b.stats.points - a.stats.points ||
      (b.stats.gf - b.stats.ga) - (a.stats.gf - a.stats.ga) ||
      b.stats.gf - a.stats.gf || a.name.localeCompare(b.name, 'pt'));
  }
  function bestXI(c) { return c.players.slice(0, 11); }
  function teamRating(c) { const x = bestXI(c); return x.reduce((s, p) => s + p.rating * (0.75 + p.fitness / 400), 0) / Math.max(1, x.length); }
  function playerValue(p) {
    const age = p.age < 22 ? 1.42 : p.age < 26 ? 1.2 : p.age <= 29 ? 1 : p.age <= 32 ? 0.72 : 0.44;
    const potential = 1 + Math.max(0, p.potential - p.rating) * 0.018;
    return Math.max(0.06, 0.045 * Math.pow(1.13, p.rating - 50) * age * potential);
  }
  function seasonWeeksLeft() { return Math.max(0, 22 - S.round); }
  function wageBill(c) { return c.players.reduce((sum, p) => sum + p.wage, 0); }
  function marketOpen() { return S.round < 3 || (S.round >= 10 && S.round <= 13); }
  function priceDemand(seller, p) {
    const xi = seller.players.indexOf(p) < 11;
    const depth = seller.players.filter(x => x.pos === p.pos).length;
    const scarcity = depth <= 2 ? 1.65 : depth <= 4 ? 1.27 : 1;
    const firstXI = xi ? 2.05 : 1.48;
    const parity = seller.division <= userClub().division ? 1.14 : 1;
    const windowPressure = S.round >= 10 && S.round <= 13 ? 0.92 : 1;
    return Number((playerValue(p) * firstXI * scarcity * parity * windowPressure).toFixed(2));
  }
  function buyerCanSign(buyer, seller, p) {
    if (buyer.players.length >= 25) return 'O plantel já tem o máximo de 25 jogadores.';
    if (buyer.players.filter(x => x.pos === p.pos).length >= 6) return 'O plantel já tem demasiadas opções para esta posição.';
    if (buyer.id !== S.userClubId && buyer.budget < playerValue(p) * 0.55) return 'O clube não tem orçamento suficiente.';
    if (buyer.id === S.userClubId && p.rating > teamRating(buyer) + (seller.division < buyer.division ? 8 : 12)) return 'O jogador não vê este clube como um passo competitivo adequado.';
    return '';
  }
  function transferPlayer(seller, buyer, p, fee, log = true) {
    if (seller.players.length <= 16 || buyer.players.length >= 25 || !seller.players.includes(p)) return false;
    seller.players.splice(seller.players.indexOf(p), 1);
    buyer.players.push(p);
    if (buyer.id === S.userClubId) {
      buyer.budget -= fee;
      p.wage = Number((p.rating * 0.000021).toFixed(4));
      buyer.players.sort((a, b) => a.pos.localeCompare(b.pos) || b.rating - a.rating);
      // Keep the first eleven as a legal XI after a signing; the new arrival starts on the bench.
      const index = buyer.players.indexOf(p);
      if (index < 11) { buyer.players.splice(index, 1); buyer.players.push(p); }
      if (log) news(`Contratação: ${p.name} chega do ${seller.name} por ${fmtM(fee)}.`);
    } else if (seller.id === S.userClubId) {
      seller.budget += fee;
      if (log) news(`Venda concluída: ${p.name} sai para o ${buyer.name} por ${fmtM(fee)}.`);
    } else {
      buyer.budget -= fee; seller.budget += fee;
      if (log) news(`${p.name} transfere-se do ${seller.name} para o ${buyer.name}.`);
    }
    return true;
  }
  function aiTransferWindow(first = false) {
    const windowId = `${S.season}-${S.round < 10 ? 'summer' : 'winter'}`;
    if (S.aiWindows.includes(windowId)) return;
    S.aiWindows.push(windowId);
    const bots = S.clubs.filter(c => !c.user);
    const deals = first ? 1 + rand(2) : 2 + rand(3);
    for (let n = 0; n < deals; n++) {
      const seller = choose(bots.filter(c => c.players.length > 16));
      const buyer = choose(bots.filter(c => c !== seller && c.players.length < 23 && c.budget > 0.5));
      if (!seller || !buyer) continue;
      const candidates = seller.players.filter(p => seller.players.indexOf(p) >= 11 || seller.players.filter(x => x.pos === p.pos).length > 3)
        .sort((a, b) => Math.abs(b.rating - teamRating(buyer)) - Math.abs(a.rating - teamRating(buyer)));
      const p = candidates[0];
      if (!p) continue;
      const need = buyer.players.filter(x => x.pos === p.pos).length <= 3;
      const ask = playerValue(p) * (seller.players.indexOf(p) < 11 ? 2.1 : 1.45);
      const bid = ask * (need ? 1.03 : 0.78);
      if (need && bid >= ask && bid <= buyer.budget && Math.random() < 0.62) transferPlayer(seller, buyer, p, Number(bid.toFixed(2)));
    }
    if (S.round < 3) rollUserOffers();
  }
  function rollUserOffers() {
    if (!S) return;
    const user = userClub();
    S.offers = [];
    if (!user || user.players.length < 17) return;
    const starters = user.players.slice(0, 11).filter(p => user.players.filter(x => x.pos === p.pos).length >= 3).sort((a, b) => b.rating - a.rating);
    const buyers = S.clubs.filter(c => !c.user && c.division <= user.division && c.budget > 1);
    const count = Math.min(starters.length, rand(3));
    for (let i = 0; i < count; i++) {
      const p = starters[i], buyer = choose(buyers);
      if (!buyer) continue;
      const fee = Number((playerValue(p) * (1.08 + Math.random() * 0.35)).toFixed(2));
      if (fee <= buyer.budget) S.offers.push({ id: randomId('offer'), playerId: p.id, buyerId: buyer.id, fee, deadline: S.round + 3 });
    }
  }
  function news(message) {
    S.news.unshift({ text: message, round: S.round, season: S.season, date: Date.now() });
    S.news = S.news.slice(0, 60);
  }
  function ledger(label, delta) {
    const c = userClub();
    c.budget = Number((c.budget + delta).toFixed(2));
    S.ledger.unshift({ label, delta: Number(delta.toFixed(2)), balance: c.budget, year: S.year, round: S.round + 1 });
    S.ledger = S.ledger.slice(0, 80);
  }
  function poisson(lambda) {
    const limit = Math.exp(-lambda); let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > limit && k < 9);
    return Math.min(8, k - 1);
  }
  function simulateResult(home, away) {
    const delta = (teamRating(home) - teamRating(away)) / 15;
    const hg = poisson(clamp(1.34 * Math.exp(delta) * 1.07, 0.2, 3.6));
    const ag = poisson(clamp(1.34 * Math.exp(-delta) * 0.94, 0.2, 3.4));
    return [hg, ag];
  }
  function recordResult(fixture, scoreHome, scoreAway) {
    if (fixture.played) return;
    fixture.played = true; fixture.scoreHome = scoreHome; fixture.scoreAway = scoreAway;
    const home = club(fixture.home), away = club(fixture.away);
    for (const [team, gf, ga] of [[home, scoreHome, scoreAway], [away, scoreAway, scoreHome]]) {
      team.stats.played++; team.stats.gf += gf; team.stats.ga += ga;
      if (gf > ga) { team.stats.wins++; team.stats.points += 3; }
      else if (gf === ga) { team.stats.draws++; team.stats.points++; }
      else team.stats.losses++;
    }
  }
  function roundFixtures(round = S.round) { return S.schedule[round] || [[], [], []]; }
  function userFixture(round = S.round) {
    for (const games of roundFixtures(round)) {
      const found = games.find(f => f.home === S.userClubId || f.away === S.userClubId);
      if (found) return found;
    }
    return null;
  }
  function simRemainingFixtures(skipFixture = null) {
    for (const games of roundFixtures()) for (const f of games) {
      if (f.played || f === skipFixture) continue;
      const [h, a] = simulateResult(club(f.home), club(f.away));
      recordResult(f, h, a);
    }
  }
  function weeklyFinance(fixture) {
    const c = userClub();
    const wage = Number(wageBill(c).toFixed(2));
    ledger('Patrocínio e bilheteira', 0.12 + c.division * 0.035);
    ledger('Salários do plantel', -wage);
    if (fixture) {
      const userHome = fixture.home === c.id;
      const our = userHome ? fixture.scoreHome : fixture.scoreAway;
      const theirs = userHome ? fixture.scoreAway : fixture.scoreHome;
      ledger(our > theirs ? 'Prémio de vitória' : our === theirs ? 'Prémio de empate' : 'Receita de jogo', our > theirs ? 0.16 : our === theirs ? 0.09 : 0.045);
      for (const p of c.players.slice(0, 11)) p.apps++;
      if (our > theirs) { const scorer = choose(c.players.slice(9, 11)); if (scorer) scorer.goals += 1 + rand(2); }
      if (our === theirs || our < theirs) { const scorer = choose(c.players.slice(9, 11)); if (scorer && Math.random() > 0.5) scorer.goals++; }
    }
  }
  function finishRound(fixture) {
    if (fixture && !fixture.played) recordResult(fixture, fixture.scoreHome, fixture.scoreAway);
    simRemainingFixtures(fixture);
    weeklyFinance(fixture);
    S.matchHistory.unshift({ year: S.year, round: S.round + 1, opponent: club(fixture?.home === S.userClubId ? fixture.away : fixture?.home)?.name || 'Adversário', score: fixture ? `${fixture.scoreHome}-${fixture.scoreAway}` : '—', played: !!fixture?.played });
    S.matchHistory = S.matchHistory.slice(0, 70);
    S.round++;
    S.offers = S.offers.filter(o => o.deadline >= S.round);
    if (S.round === 10 && marketOpen()) { aiTransferWindow(); news('Abriu a janela de transferências de inverno.'); }
    if (S.round === 3) news('A janela de transferências de verão fechou.');
    if (S.round >= 22) S.lastResult = null;
    save();
  }
  function beginCareerMatch() {
    const fixture = userFixture();
    if (!fixture || fixture.played || !engine?.ready?.()) { toast('O motor 3D ainda está a preparar o campo. Tenta novamente em instantes.', 'warning'); return; }
    const home = userClub();
    const away = club(fixture.home === home.id ? fixture.away : fixture.home);
    activeMatch = { fixtureId: fixture.id, opponentId: away.id, startedAt: Date.now(), substitutions: 0, side: fixture.home === home.id ? 'home' : 'away' };
    liveOut = null;
    if (!engine.start(toEngineClub(home), toEngineClub(away))) {
      activeMatch = null;
      toast('Não foi possível iniciar a partida de carreira. Volta ao menu e tenta novamente.', 'error');
      return;
    }
    shell.hidden = true;
    document.body.classList.add('career-in-match');
    liveButton.hidden = false;
    liveButton.textContent = 'SUBS · 0/5';
    engine.onFulltime = onFulltime;
  }
  function toEngineClub(c) {
    const color = c.kit || '#19c7ad';
    const hex = color.replace('#', '');
    const primary = parseInt(hex, 16) || 1689517;
    const secondary = parseInt((c.secondary || '#f4fbff').replace('#', ''), 16) || 16053492;
    const positions = { GR: 'GK', DEF: 'CB', MED: 'CM', AVA: 'ST' };
    const roster = c.players.map((p, i) => {
      const r = p.rating, pos = positions[p.pos] || 'CM';
      const stats = pos === 'GK'
        ? [Math.round(r * 0.58), Math.round(r * 0.16), Math.round(r * 0.48), Math.round(r * 0.44), Math.round(r * 0.47), Math.round(r * 0.67)]
        : [Math.round(r + (p.pos === 'AVA' ? 8 : 0)), Math.round(r + (p.pos === 'AVA' ? 7 : -2)), Math.round(r + (p.pos === 'MED' ? 5 : 0)), Math.round(r + (p.pos === 'MED' ? 5 : -1)), Math.round(r + (p.pos === 'DEF' ? 9 : -3)), Math.round(r + 2)];
      return { number: i + 1, name: p.name, pos, ovr: r, stats };
    });
    return {
      id: `career-${c.id}`, name: c.name.toUpperCase(), short: c.short.slice(0, 4), region: 'Career', league: DIVISION_NAMES[c.division],
      primary, secondary, stripe: secondary, socks: primary, keeper: 0x202938, numberColor: 0xffffff, pattern: 1,
      ui: color, roster
    };
  }
  function onFulltime(score) {
    if (!activeMatch || !S) return;
    const f = userFixture();
    if (!f || f.id !== activeMatch.fixtureId) { activeMatch = null; return; }
    const userAtHome = f.home === S.userClubId;
    f.scoreHome = userAtHome ? score.home : score.away;
    f.scoreAway = userAtHome ? score.away : score.home;
    const us = userAtHome ? score.home : score.away;
    const them = userAtHome ? score.away : score.home;
    recordResult(f, f.scoreHome, f.scoreAway);
    simRemainingFixtures(f);
    weeklyFinance(f);
    const opponent = club(activeMatch.opponentId);
    const finalScore = `${us}–${them}`;
    S.lastResult = { opponent: opponent.name, score: finalScore, userGoals: us, conceded: them, won: us > them, drawn: us === them, lost: us < them, year: S.year, round: S.round + 1 };
    news(`Jornada ${S.round + 1}: ${userClub().name} ${finalScore} ${opponent.name}.`);
    S.matchHistory.unshift({ year: S.year, round: S.round + 1, opponent: opponent.name, score: finalScore, played: true });
    S.matchHistory = S.matchHistory.slice(0, 70);
    S.round++;
    S.offers = S.offers.filter(o => o.deadline >= S.round);
    if (S.round === 3) news('A janela de transferências de verão fechou.');
    if (S.round === 10) { aiTransferWindow(); news('Abriu a janela de transferências de inverno.'); }
    activeMatch = null;
    liveButton.hidden = true;
    document.body.classList.remove('career-in-match');
    engine.onFulltime = null;
    save();
    shell.hidden = false;
    shell.classList.add('career-result-open');
    tab = 'central';
    render();
  }
  function handleLeagueMatch() { beginCareerMatch(); }
  function enginePauseForSubs() {
    if (!activeMatch || !S || activeMatch.substitutions >= 5) { toast(activeMatch ? 'Já usaste as cinco substituições.' : 'Não há uma partida de carreira em andamento.', 'warning'); return; }
    engine.pause();
    liveOut = null;
    shell.hidden = false;
    shell.classList.add('career-subs-open');
    renderSubs();
  }
  function swapInMatch(outId, inId) {
    if (!activeMatch || activeMatch.substitutions >= 5) return;
    const team = userClub();
    const oi = team.players.findIndex(p => p.id === outId), ii = team.players.findIndex(p => p.id === inId);
    if (oi < 0 || ii < 11 || oi >= 11 || !samePosition(team.players[oi].pos, team.players[ii].pos)) { toast('Escolhe um jogador da mesma posição.', 'warning'); return; }
    [team.players[oi], team.players[ii]] = [team.players[ii], team.players[oi]];
    team.players[oi].fitness = Math.max(team.players[oi].fitness, 90);
    activeMatch.substitutions++;
    if (!engine.applyLineups(toEngineClub(team), toEngineClub(club(activeMatch.opponentId)))) {
      [team.players[oi], team.players[ii]] = [team.players[ii], team.players[oi]];
      activeMatch.substitutions--;
      toast('Não foi possível atualizar o onze durante esta partida.', 'error'); return;
    }
    news(`Substituição: ${team.players[oi].name} entra por ${team.players[ii].name}.`);
    save();
    liveButton.textContent = `SUBS · ${activeMatch.substitutions}/5`;
    shell.classList.remove('career-subs-open');
    shell.hidden = true;
    engine.resume();
  }
  function samePosition(a, b) {
    const group = p => p === 'GR' ? 'GR' : p === 'DEF' ? 'DEF' : p === 'MED' ? 'MED' : 'AVA';
    return group(a) === group(b);
  }
  function renderSubs() {
    const c = userClub();
    shell.innerHTML = `<section class="career-sheet career-sub-sheet" role="dialog" aria-modal="true" aria-labelledby="career-sub-title">
      <div class="career-sheet-top"><div><p class="career-kicker">GESTÃO DE JOGO · ${activeMatch.substitutions}/5</p><h2 id="career-sub-title">Substituições</h2></div><button class="career-icon" data-action="close-subs" aria-label="Fechar">×</button></div>
      <p class="career-help">Seleciona quem sai e depois um suplente da mesma posição. A partida fica em pausa enquanto decides.</p>
      ${liveOut ? `<div class="career-selected">Sai: <strong>${esc(c.players.find(p => p.id === liveOut)?.name)}</strong> · escolhe quem entra</div>` : '<div class="career-selected">1. Escolhe um titular para sair</div>'}
      <div class="career-player-list">${c.players.slice(liveOut ? 11 : 0, liveOut ? 25 : 11).map(p => `<button class="career-player-choice" data-action="${liveOut ? 'sub-in' : 'sub-out'}" data-id="${esc(p.id)}" ${liveOut && !samePosition(c.players.find(x => x.id === liveOut)?.pos, p.pos) ? 'disabled' : ''}>
        <span class="career-rating">${p.rating}</span><span class="career-player-copy"><b>${esc(p.name)}</b><small>${POSITIONS[['GR','DEF','MED','AVA'].indexOf(p.pos)]} · ${p.age} anos</small></span><span class="career-chip">${liveOut ? 'ENTRA' : 'SAI'}</span></button>`).join('')}</div>
      <div class="career-sheet-foot"><button class="career-secondary" data-action="close-subs">Voltar ao jogo</button></div>
    </section>`;
    shell.hidden = false;
  }
  function endSeason() {
    const tables = [0, 1, 2].map(sortedTable);
    const oldDivision = userClub().division;
    const oldPosition = tables[oldDivision].findIndex(c => c.id === S.userClubId) + 1;
    const movement = new Map();
    for (let d = 0; d < 2; d++) for (const c of tables[d].slice(-3)) movement.set(c.id, d + 1);
    for (let d = 1; d < 3; d++) for (const c of tables[d].slice(0, 3)) movement.set(c.id, d - 1);
    for (const [id, d] of movement) club(id).division = d;
    const me = userClub();
    const newDivision = me.division;
    if (newDivision < oldDivision) { S.totals.promotions++; news(`SUBIDA! ${me.name} termina em ${oldPosition}.º e sobe para a ${DIVISION_NAMES[newDivision]}.`); }
    else if (newDivision > oldDivision) news(`Descida: ${me.name} cai para a ${DIVISION_NAMES[newDivision]}.`);
    else news(`${me.name} conclui a época em ${oldPosition}.º lugar.`);
    if (oldPosition === 1) S.totals.titles++;
    const prize = [1.65, 1.0, 0.62][newDivision] + Math.max(0, 13 - oldPosition) * 0.11;
    ledger(`Prémio de classificação · ${oldPosition}.º lugar`, prize);
    for (const c of S.clubs) {
      for (let i = 0; i < c.players.length; i++) {
        const p = c.players[i]; p.age++;
        if (p.age > 35) { c.players[i] = newPlayer(p.pos, [78, 68, 58][c.division], i); news(`${c.name} promove um jovem da formação para substituir um jogador retirado.`); }
        else p.rating = clamp(p.rating + (p.age < 24 ? rand(4) : p.age < 30 ? rand(3) - 1 : -rand(4)), 42, 94);
        p.fitness = clamp(p.fitness + 8 + rand(8), 60, 100);
      }
      if (!c.user) c.budget = Number((c.budget + (c.division === 0 ? 1.2 : c.division === 1 ? 0.62 : 0.28)).toFixed(2));
      c.history.unshift({ season: S.season, division: c.division, position: sortedTable(c.division).findIndex(x => x.id === c.id) + 1 });
      c.history = c.history.slice(0, 4);
    }
    S.year++; S.season++; S.lastResult = null;
    S.seed = (S.seed * 1664525 + 1013904223) >>> 0;
    buildSeason();
    aiTransferWindow(true);
    save(); tab = 'central'; render();
  }
  function listMarket() {
    const user = userClub();
    return S.clubs.filter(c => !c.user).flatMap(c => c.players.map(p => ({ club: c, player: p, demand: priceDemand(c, p) })))
      .filter(item => item.club.players.length > 16 && item.player.rating <= teamRating(user) + (item.club.division < user.division ? 11 : 14))
      .sort((a, b) => b.player.rating - a.player.rating);
  }
  function makeOffer(playerId) {
    if (!marketOpen()) { toast('Mercado fechado. As janelas abrem antes da jornada 1 e entre as jornadas 11–14.', 'warning'); return; }
    const item = listMarket().find(x => x.player.id === playerId);
    if (!item) return;
    const { club: seller, player: p, demand } = item;
    const denied = buyerCanSign(userClub(), seller, p);
    if (denied) { toast(denied, 'warning'); return; }
    const ask = Number(prompt(`Proposta formal por ${p.name}\nClube: ${seller.name}\nClassificação: ${p.rating} · ${POSITIONS[['GR','DEF','MED','AVA'].indexOf(p.pos)]} · ${p.age} anos\nValor de referência: ${fmtM(playerValue(p))}\nPedido do clube: ${fmtM(demand)}\nOrçamento: ${fmtM(userClub().budget)}\n\nA direção do ${seller.name} é exigente. Uma proposta abaixo do pedido será recusada.`, String(demand).replace('.', ','))?.replace(',', '.'));
    if (!Number.isFinite(ask) || ask <= 0) return;
    if (ask > userClub().budget) { toast('Proposta acima do orçamento disponível.', 'error'); return; }
    const key = `${S.season}:${S.round}:${seller.id}:${p.id}`;
    const tries = S.negotiations[key] || 0;
    if (ask < demand) {
      S.negotiations[key] = tries + 1;
      const counter = Number((demand * (tries ? 1.08 : 1)).toFixed(2));
      save();
      if (ask < demand * 0.72) toast(`${seller.name} considera a proposta insuficiente e encerra esta ronda de negociações. Pedido: ${fmtM(counter)}.`, 'warning');
      else toast(`${seller.name} recusa e mantém o preço. Contraproposta: ${fmtM(counter)}.`, 'warning');
      return;
    }
    if (ask < demand * 1.05 && seller.players.indexOf(p) < 11 && seller.division === userClub().division && Math.random() < 0.26) {
      toast(`${seller.name} rejeita a última oferta pelo seu titular. Reabre as conversações mais tarde.`, 'warning'); return;
    }
    transferPlayer(seller, userClub(), p, ask);
    const wage = Number((p.rating * 0.000021).toFixed(4));
    S.ledger.unshift({ label: `Salário anual · ${p.name}`, delta: -wage * 22, balance: userClub().budget, year: S.year, round: S.round + 1 });
    save(); render();
  }
  function decideOffer(offerId, accept) {
    const offer = S.offers.find(o => o.id === offerId);
    if (!offer) return;
    const p = userClub().players.find(x => x.id === offer.playerId), buyer = club(offer.buyerId);
    if (!p || !buyer) { S.offers = S.offers.filter(o => o.id !== offerId); save(); render(); return; }
    if (accept) {
      if (userClub().players.length <= 16 || userClub().players.filter(x => x.pos === p.pos).length <= 2) { toast('Não podes vender: o plantel ficaria sem cobertura suficiente nessa posição.', 'warning'); return; }
      transferPlayer(userClub(), buyer, p, offer.fee);
    } else news(`Proposta de ${buyer.name} por ${p.name} recusada.`);
    S.offers = S.offers.filter(o => o.id !== offerId);
    save(); render();
  }
  function offerToUser(id) { decideOffer(id, true); }
  function requestOffer(id) { decideOffer(id, false); }
  function markAsTransferListed(id) {
    const p = userClub().players.find(x => x.id === id);
    if (!p || userClub().players.indexOf(p) < 11 || userClub().players.length <= 16) { toast('Mantém pelo menos 16 jogadores e um titular por posição.', 'warning'); return; }
    if (userClub().transferList.includes(id)) userClub().transferList = userClub().transferList.filter(x => x !== id);
    else userClub().transferList.push(id);
    save(); render();
  }
  function swapLineup(id) {
    const c = userClub(), i = c.players.findIndex(p => p.id === id);
    if (i < 0) return;
    const p = c.players[i];
    if (i < 11) {
      const j = c.players.findIndex((x, n) => n >= 11 && x.pos === p.pos);
      if (j < 0) { toast('Não há um suplente disponível para esta posição.', 'warning'); return; }
      [c.players[i], c.players[j]] = [c.players[j], c.players[i]];
    } else {
      const j = c.players.findIndex((x, n) => n < 11 && x.pos === p.pos);
      if (j < 0) { toast('Não há um titular dessa posição para trocar.', 'warning'); return; }
      [c.players[i], c.players[j]] = [c.players[j], c.players[i]];
    }
    save(); render();
  }
  function confirmTransferOffer(playerId) {
    const p = userClub().players.find(x => x.id === playerId);
    if (!p) return;
    const raw = prompt(`Aceitar uma oferta de outro clube por ${p.name}?\nValor de mercado: ${fmtM(playerValue(p))}\n\nIntroduz o preço mínimo em M€ que aceitas (0 para cancelar).`, (playerValue(p) * 1.4).toFixed(2));
    const minimum = Number(String(raw || '').replace(',', '.'));
    if (!Number.isFinite(minimum) || minimum <= 0) return;
    if (userClub().players.length <= 16 || userClub().players.filter(x => x.pos === p.pos).length <= 2) { toast('Não podes vender: plantel demasiado curto.', 'warning'); return; }
    const buyers = S.clubs.filter(c => !c.user && c.players.length < 25 && c.budget >= minimum && c.division <= userClub().division && c.players.filter(x => x.pos === p.pos).length <= 3);
    if (!buyers.length) { toast('Nenhum clube apresentou uma proposta que satisfaça o preço e as condições do jogador.', 'warning'); return; }
    const buyer = buyers.sort((a, b) => b.budget - a.budget)[0];
    const bid = Math.min(buyer.budget, playerValue(p) * (1.18 + Math.random() * 0.24));
    if (bid < minimum) { toast(`${buyer.name} oferece ${fmtM(bid)}, abaixo do mínimo pedido.`, 'warning'); return; }
    transferPlayer(userClub(), buyer, p, Number(bid.toFixed(2)));
    save(); render();
  }
  function progressToNextRound() {
    if (S.round >= 22) return;
    const f = userFixture();
    if (!f || f.played) { toast('O calendário não encontrou o próximo jogo. Guarda a carreira e volta a abrir.', 'error'); return; }
    if (!confirm(`Simular a jornada ${S.round + 1} e resolver a partida contra ${club(f.home === S.userClubId ? f.away : f.home).name}?`)) return;
    const [h, a] = simulateResult(club(f.home), club(f.away));
    recordResult(f, h, a);
    simRemainingFixtures(f);
    weeklyFinance(f);
    const userHome = f.home === S.userClubId;
    const us = userHome ? h : a, them = userHome ? a : h;
    S.lastResult = { opponent: club(userHome ? f.away : f.home).name, score: `${us}–${them}`, userGoals: us, conceded: them, won: us > them, drawn: us === them, lost: us < them, year: S.year, round: S.round + 1, simulated: true };
    news(`Jornada ${S.round + 1} simulada: ${userClub().name} ${us}–${them} ${S.lastResult.opponent}.`);
    S.matchHistory.unshift({ year: S.year, round: S.round + 1, opponent: S.lastResult.opponent, score: S.lastResult.score, played: false });
    S.matchHistory = S.matchHistory.slice(0, 70);
    S.round++;
    S.offers = S.offers.filter(o => o.deadline >= S.round);
    if (S.round === 3) news('A janela de transferências de verão fechou.');
    if (S.round === 10) { aiTransferWindow(); news('Abriu a janela de transferências de inverno.'); }
    save(); render();
  }
  function onTab(next) { tab = next; shell.classList.remove('career-result-open'); render(); }
  function toast(message, kind = 'neutral') {
    let box = $('#career-toast');
    if (!box && shell) { box = document.createElement('div'); box.id = 'career-toast'; box.className = 'career-toast'; shell.appendChild(box); }
    if (!box) return;
    box.textContent = message; box.dataset.kind = kind; box.classList.add('visible');
    clearTimeout(box._timer); box._timer = setTimeout(() => box.classList.remove('visible'), 3600);
  }
  function winTag(i, d) { return i < 3 && d > 0 ? 'career-row-up' : i >= 9 && d < 2 ? 'career-row-down' : ''; }
  function tableMarkup(d) {
    const list = sortedTable(d);
    return `<div class="career-table-wrap"><table class="career-table"><thead><tr><th>#</th><th>Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>DG</th><th>Pts</th></tr></thead><tbody>${list.map((c, i) => `<tr class="${winTag(i, d)} ${c.id === S.userClubId ? 'career-my-team' : ''}"><td>${i + 1}</td><td><span class="career-club-cell"><i style="--club:${esc(c.kit)}"></i>${esc(c.name)}${c.id === S.userClubId ? '<b class="career-you">TU</b>' : ''}</span></td><td>${c.stats.played}</td><td>${c.stats.wins}</td><td>${c.stats.draws}</td><td>${c.stats.losses}</td><td>${c.stats.gf - c.stats.ga}</td><td><strong>${c.stats.points}</strong></td></tr>`).join('')}</tbody></table></div><p class="career-legend"><span>▲ subida</span><span>▼ descida</span></p>`;
  }
  function progressCard() {
    const user = userClub(), fixture = userFixture();
    const current = sortedTable(user.division).findIndex(c => c.id === user.id) + 1;
    const recent = S.matchHistory.slice(0, 4);
    return `<div class="career-main-grid"><section class="career-card career-next-match"><div class="career-card-heading"><div><p class="career-kicker">PRÓXIMO JOGO · JORNADA ${Math.min(S.round + 1, 22)} / 22</p><h2>${fixture ? `vs ${esc(club(fixture.home === user.id ? fixture.away : fixture.home).name)}` : 'Época concluída'}</h2></div><span class="career-division-pill">${DIVISION_NAMES[user.division]}</span></div>
      ${fixture && S.round < 22 ? `<div class="career-match-line"><div><b>${esc(user.name)}</b><small>${fixture.home === user.id ? 'CASA' : 'FORA'}</small></div><span>VS</span><div><b>${esc(club(fixture.home === user.id ? fixture.away : fixture.home).name)}</b><small>${fixture.home === user.id ? 'FORA' : 'CASA'}</small></div></div><div class="career-match-actions"><button class="career-primary" data-action="play-match" ${engine?.ready?.() ? '' : 'disabled'}>JOGAR NO MOTOR 3D</button><button class="career-secondary" data-action="simulate-round">Simular jornada</button></div><p class="career-footnote">Partida jogada no mesmo motor 3D, com os controlos do jogo normal.</p>` : `<button class="career-primary" data-action="end-season">Concluir época e processar subidas/descidas</button>`}
      <div class="career-kpis"><div><small>CLASSIFICAÇÃO</small><b>${current}.º</b></div><div><small>PONTOS</small><b>${user.stats.points}</b></div><div><small>ORÇAMENTO</small><b>${fmtM(user.budget)}</b></div><div><small>PLANTEL</small><b>${user.players.length} atletas</b></div></div></section>
      <section class="career-card career-news"><div class="career-card-heading"><div><p class="career-kicker">NOTÍCIAS</p><h2>Da época ${S.year}</h2></div><span class="career-live-dot"></span></div><div class="career-news-list">${S.news.slice(0, 5).map(item => `<article><i></i><p>${esc(typeof item === 'string' ? item : item.text)}</p></article>`).join('') || '<p class="career-muted">Ainda sem notícias.</p>'}</div>${recent.length ? `<div class="career-recent">${recent.map(m => `<span><small>J${m.round}</small><b>${esc(m.score)}</b><small>${esc(m.opponent)}</small></span>`).join('')}</div>` : ''}</section></div>
      <section class="career-card career-table-card"><div class="career-card-heading"><div><p class="career-kicker">CORRIDA À SUBIDA</p><h2>Tabela · ${DIVISION_NAMES[user.division]}</h2></div><button class="career-text-button" data-action="tab" data-tab="liga">Ver as 3 divisões →</button></div>${tableMarkup(user.division)}</section>`;
  }
  function squadMarkup() {
    const c = userClub();
    return `<section class="career-card"><div class="career-card-heading"><div><p class="career-kicker">PLANTEL · ${c.players.length}/25</p><h2>Onze inicial e suplentes</h2></div><span class="career-division-pill">Força ${Math.round(teamRating(c))}</span></div><p class="career-help">Toca em Titular/Banco para trocar jogadores da mesma posição. Mantém pelo menos 16 atletas no plantel.</p>
      <div class="career-squad-grid"><div><h3>Onze inicial</h3>${c.players.slice(0, 11).map(p => playerRow(p, 'Titular', true)).join('')}</div><div><h3>Banco</h3>${c.players.slice(11).map(p => playerRow(p, 'Suplente', false)).join('')}</div></div>
      <div class="career-lineup-note"><b>Substituições em jogo</b><span>Até 5 por partida. A troca é feita no botão SUBS durante o jogo e pausa o motor enquanto escolhes.</span></div></section>`;
  }
  function playerRow(p, label, starter) {
    return `<article class="career-player-row"><span class="career-rating">${p.rating}</span><span class="career-player-copy"><b>${esc(p.name)}</b><small>${POSITIONS[['GR','DEF','MED','AVA'].indexOf(p.pos)]} · ${p.age} anos · potencial ${p.potential} · ${Math.round(p.fitness)}% condição</small></span><span class="career-player-value">${fmtM(playerValue(p))}</span><button class="career-chip ${starter ? 'is-starter' : ''}" data-action="lineup" data-id="${esc(p.id)}">${label}</button><button class="career-icon" data-action="list-player" data-id="${esc(p.id)}" aria-label="${userClub().transferList.includes(p.id) ? 'Retirar da lista' : 'Colocar à venda'}">${userClub().transferList.includes(p.id) ? '✓' : '€'}</button></article>`;
  }
  function marketMarkup() {
    const list = listMarket();
    const isOpen = marketOpen();
    return `<section class="career-card"><div class="career-card-heading"><div><p class="career-kicker">MERCADO · ${isOpen ? 'ABERTO' : 'FECHADO'}</p><h2>Contrata com critério</h2></div><span class="career-market-indicator ${isOpen ? 'is-open' : ''}"></span></div>
      <p class="career-help">Os clubes protegem os titulares e recusam ofertas baixas. Há janelas antes da jornada 1 e entre as jornadas 11–14. Valor de mercado não é o preço pedido.</p>
      ${S.offers.length ? `<div class="career-offer-box"><h3>Propostas recebidas</h3>${S.offers.map(o => { const p = userClub().players.find(x => x.id === o.playerId); return p ? `<article class="career-offer-row"><span><b>${esc(club(o.buyerId).name)}</b> por ${esc(p.name)}<small>Proposta firme · ${fmtM(o.fee)}</small></span><button class="career-primary small" data-action="accept-offer" data-id="${o.id}">Aceitar</button><button class="career-secondary small" data-action="reject-offer" data-id="${o.id}">Recusar</button></article>` : ''; }).join('')}</div>` : ''}
      <div class="career-market-controls"><input id="career-market-search" type="search" placeholder="Procurar jogador, clube ou posição" aria-label="Procurar no mercado"><select id="career-market-position"><option value="">Todas as posições</option>${POSITIONS.map((p, i) => `<option value="${p}">${p}</option>`).join('')}</select></div>
      <div class="career-market-list">${list.map(({ club: from, player: p, demand }) => `<article class="career-player-row career-market-player" data-search="${esc(`${p.name} ${from.name} ${p.pos}`.toLocaleLowerCase('pt'))}" data-position="${p.pos}"><span class="career-rating">${p.rating}</span><span class="career-player-copy"><b>${esc(p.name)}</b><small>${POSITIONS[['GR','DEF','MED','AVA'].indexOf(p.pos)]} · ${p.age} anos · potencial ${p.potential} · ${esc(from.name)} · ${DIVISION_NAMES[from.division]}</small></span><span class="career-player-value"><small>Pedido</small><b>${fmtM(demand)}</b></span><button class="career-primary small" data-action="offer" data-id="${esc(p.id)}" ${!isOpen ? 'disabled' : ''}>Propor</button></article>`).join('') || '<p class="career-muted">Nenhum jogador disponível.</p>'}</div></section>
      <section class="career-card"><div class="career-card-heading"><div><p class="career-kicker">GESTÃO DE VENDAS</p><h2>Jogadores na lista</h2></div></div>${userClub().players.filter(p => userClub().transferList.includes(p.id)).map(p => `<article class="career-player-row"><span class="career-rating">${p.rating}</span><span class="career-player-copy"><b>${esc(p.name)}</b><small>${POSITIONS[['GR','DEF','MED','AVA'].indexOf(p.pos)]} · valor ${fmtM(playerValue(p))}</small></span><button class="career-secondary small" data-action="request-sale" data-id="${esc(p.id)}">Pedir ofertas</button></article>`).join('') || '<p class="career-muted">Nenhum jogador à venda. As propostas de bots são avaliadas de acordo com orçamento, nível e profundidade do plantel.</p>'}</section>`;
  }
  function leagueMarkup() {
    const user = userClub();
    return `<div class="career-leagues-intro"><p>Três divisões, 12 clubes por divisão e 22 jornadas. Os 3 primeiros sobem; os 3 últimos descem. Critérios de desempate: pontos, diferença de golos e golos marcados.</p><div class="career-promotion-rule"><b>3 sobem</b><span>Top 3 das divisões 2 e 3</span></div><div class="career-relegation-rule"><b>3 descem</b><span>Últimos 3 das divisões 1 e 2</span></div></div>
      ${[0, 1, 2].map(d => `<section class="career-card career-table-card"><div class="career-card-heading"><div><p class="career-kicker">DIVISÃO ${d + 1} · ${d === 0 ? 'TÍTULO' : d === 2 ? 'LUTA PELA SUBIDA' : 'LUTA PELA SUBIDA E MANUTENÇÃO'}</p><h2>${DIVISION_NAMES[d]}</h2></div><span class="career-division-pill">${d === user.division ? 'A TUA LIGA' : '12 CLUBES'}</span></div>${tableMarkup(d)}</section>`).join('')}`;
  }
  function financeMarkup() {
    const c = userClub(), weekly = wageBill(c);
    const rows = S.ledger.slice(0, 20);
    return `<div class="career-finance-grid"><section class="career-card career-budget-card"><p class="career-kicker">TESOURARIA</p><h2>${fmtM(c.budget)}</h2><p>Saldo disponível para transferências e operação.</p><div class="career-finance-stat"><span>Salários semanais</span><b>${fmtM(weekly)}</b></div><div class="career-finance-stat"><span>Receitas previstas/jornada</span><b>${fmtM(0.12 + c.division * 0.035)}</b></div><div class="career-finance-stat"><span>Valor estimado do plantel</span><b>${fmtM(c.players.reduce((n, p) => n + playerValue(p), 0))}</b></div><div class="career-budget-bar"><i style="width:${clamp(c.budget / 20 * 100, 2, 100)}%"></i></div><small>${c.budget < 0 ? 'Atenção: saldo negativo. Reduz custos ou vende atletas.' : 'A direção acompanha receitas, salários e despesa de transferências.'}</small></section>
      <section class="career-card"><div class="career-card-heading"><div><p class="career-kicker">MOVIMENTOS</p><h2>Livro de contas</h2></div></div><div class="career-ledger">${rows.map(r => `<div><span><b>${esc(r.label)}</b><small>Época ${r.year} · Jornada ${r.round}</small></span><strong class="${r.delta >= 0 ? 'positive' : 'negative'}">${r.delta >= 0 ? '+' : ''}${fmtM(r.delta)}</strong></div>`).join('') || '<p class="career-muted">Ainda não há movimentos registados.</p>'}</div></section></div>`;
  }
  function historyMarkup() {
    const rows = S.matchHistory.slice(0, 22);
    return `<section class="career-card"><div class="career-card-heading"><div><p class="career-kicker">ÉPOCA ${S.year} · JORNADA ${Math.min(S.round, 22)} / 22</p><h2>Calendário e resultados</h2></div><span class="career-division-pill">${DIVISION_NAMES[userClub().division]}</span></div>
      <div class="career-calendar">${Array.from({ length: 22 }, (_, i) => { const f = userFixture(i); const old = S.matchHistory.find(m => m.year === S.year && m.round === i + 1); return `<div class="career-fixture ${i + 1 === S.round ? 'is-current' : ''} ${old ? 'is-played' : ''}"><b>J${String(i + 1).padStart(2, '0')}</b><span>${f ? esc(club(f.home === S.userClubId ? f.away : f.home).name) : '—'}</span><small>${old ? esc(old.score) : i + 1 === S.round + 1 ? 'PRÓXIMO' : '—'}</small></div>`; }).join('')}</div></section>`;
  }
  function render() {
    if (!shell || !S) return renderWelcome();
    const c = userClub();
    const tabs = [
      ['central', 'Central'], ['liga', 'Liga'], ['calendario', 'Calendário'],
      ['plantel', 'Plantel'], ['mercado', 'Mercado'], ['financas', 'Finanças']
    ];
    let content = tab === 'liga' ? leagueMarkup() : tab === 'calendario' ? historyMarkup() : tab === 'plantel' ? squadMarkup() : tab === 'mercado' ? marketMarkup() : tab === 'financas' ? financeMarkup() : progressCard();
    shell.innerHTML = `<div class="career-frame"><header class="career-header"><button class="career-back" data-action="back">‹ <span>JOGO</span></button><div class="career-brand"><span class="career-brand-ball">N</span><span><b>FUTEBOL</b><small>MODO CARREIRA · ÉPOCA ${S.year}</small></span></div><div class="career-header-club"><i style="--club:${esc(c.kit)}"></i><span><b>${esc(c.name)}</b><small>${DIVISION_NAMES[c.division]} · ${c.stats.played} / 22 jornadas</small></span><strong>${fmtM(c.budget)}</strong></div></header>
      <nav class="career-tabs" aria-label="Gestão da carreira">${tabs.map(([id, label]) => `<button data-action="tab" data-tab="${id}" class="${tab === id ? 'is-active' : ''}">${label}${id === 'mercado' && S.offers.length ? `<b class="career-tab-count">${S.offers.length}</b>` : ''}</button>`).join('')}</nav>
      <main class="career-content"><div class="career-page-title"><div><p class="career-kicker">${esc(c.name)} · ${DIVISION_NAMES[c.division]} · ÉPOCA ${S.year}</p><h1>${tab === 'central' ? 'A época começa agora.' : tabs.find(t => t[0] === tab)?.[1]}</h1></div><button class="career-icon" data-action="save" title="Guardar carreira">↥</button></div>${content}</main>
      <footer class="career-footer"><span>O progresso é guardado automaticamente neste dispositivo.</span><button data-action="reset">Nova carreira</button></footer>
      <div class="career-result-banner" ${S.lastResult ? '' : 'hidden'}><span><small>ÚLTIMO RESULTADO · J${S.lastResult?.round || ''}</small><b>${esc(S.lastResult?.score || '')} vs ${esc(S.lastResult?.opponent || '')}</b></span><button data-action="dismiss-result">Continuar</button></div>
    </div>`;
    bindSearch();
  }
  function renderWelcome() {
    if (!shell) return;
    const saved = S;
    shell.innerHTML = `<div class="career-frame career-welcome"><header class="career-header"><button class="career-back" data-action="back">‹ <span>JOGO</span></button><div class="career-brand"><span class="career-brand-ball">N</span><span><b>FUTEBOL</b><small>GESTÃO · PLANTEL · PROMOÇÃO</small></span></div><span class="career-welcome-label">LIGA NACIONAL</span></header><main class="career-welcome-main"><section class="career-welcome-copy"><p class="career-kicker">UMA ÉPOCA. TRÊS DIVISÕES. UM CLUBE.</p><h1>Constrói o teu<br><em>caminho até ao topo.</em></h1><p>Gere o plantel, negoceia com clubes exigentes, joga as partidas no motor 3D original e luta pela subida. Três divisões. Três lugares de promoção. Três lugares de descida.</p><div class="career-welcome-facts"><span><b>36</b> clubes</span><span><b>22</b> jornadas</span><span><b>5</b> substituições</span><span><b>1</b> motor 3D</span></div></section><section class="career-create-card"><p class="career-kicker">COMEÇA NA 3.ª DIVISÃO</p><h2>Cria o teu clube</h2><label for="career-club-name">Nome do clube</label><input id="career-club-name" maxlength="32" value="${saved ? esc(userClub().name) : 'Atlético Nova'}" autocomplete="organization" placeholder="Ex.: Atlético Nova"><p>Escolhe um nome. A direção entrega-te um plantel inicial, orçamento e calendário.</p><button class="career-primary" data-action="create-career">${saved ? 'RETOMAR CARREIRA' : 'COMEÇAR A CARREIRA'}</button>${saved ? `<button class="career-secondary career-delete" data-action="reset">Apagar carreira guardada</button>` : ''}<div class="career-create-note">A carreira é guardada automaticamente no teu dispositivo.</div></section></main><div class="career-welcome-bottom"><span>SUBIDA: 3 primeiros · DESCIDA: 3 últimos</span><span>JOGABILIDADE ORIGINAL NOVA FOOTBALL 26</span></div></div>`;
  }
  function bindSearch() {
    const search = $('#career-market-search', shell), position = $('#career-market-position', shell);
    if (!search) return;
    const apply = () => {
      const q = search.value.trim().toLocaleLowerCase('pt'), pos = position.value;
      $$('.career-market-player', shell).forEach(row => { row.hidden = !row.dataset.search.includes(q) || (!!pos && row.dataset.position !== pos); });
    };
    search.addEventListener('input', apply); position.addEventListener('change', apply);
  }
  function rootClick(event) {
    const button = event.target.closest('[data-action]');
    if (!button || !shell.contains(button) || button.disabled) return;
    const action = button.dataset.action, id = button.dataset.id;
    if (action === 'create-career') {
      const name = ($('#career-club-name', shell)?.value || '').replace(/[<>]/g, '').trim().slice(0, 32);
      if (!name) { toast('Escreve um nome para o teu clube.', 'warning'); $('#career-club-name', shell)?.focus(); return; }
      if (S && !confirm(`Retomar a carreira de ${userClub().name}?\n\nEscolhe “Cancelar” se preferires criar uma carreira nova.`)) newCareer(name);
      else if (!S) newCareer(name);
      tab = 'central'; shell.classList.remove('career-result-open'); render(); return;
    }
    if (action === 'back') {
      if (activeMatch) { toast('A partida de carreira está em andamento. Usa SUBS para gerir o plantel.', 'warning'); return; }
      shell.hidden = true; shell.classList.remove('career-result-open'); return;
    }
    if (action === 'tab') { onTab(button.dataset.tab); return; }
    if (action === 'play-match') { beginCareerMatch(); return; }
    if (action === 'simulate-round') { progressToNextRound(); return; }
    if (action === 'end-season') { if (confirm('Terminar a época? As classificações serão processadas e os 3 primeiros/últimos subirão/descerão.')) endSeason(); return; }
    if (action === 'lineup') { swapLineup(id); return; }
    if (action === 'offer') { makeOffer(id); return; }
    if (action === 'accept-offer') { offerToUser(id); return; }
    if (action === 'reject-offer') { requestOffer(id); return; }
    if (action === 'request-sale') { const p = userClub().players.find(x => x.id === id); if (p) confirmTransferOffer(id); return; }
    if (action === 'list-player') { markAsTransferListed(id); return; }
    if (action === 'dismiss-result') { S.lastResult = null; shell.classList.remove('career-result-open'); save(); render(); return; }
    if (action === 'save') { save(); toast('Carreira guardada.', 'neutral'); return; }
    if (action === 'reset') {
      if (confirm('Apagar a carreira atual e começar de novo? Esta ação não pode ser anulada.')) { S = null; activeMatch = null; localStorage.removeItem(SAVE_KEY); tab = 'central'; renderWelcome(); }
      return;
    }
    if (action === 'close-subs') { liveOut = null; shell.hidden = true; shell.classList.remove('career-subs-open'); engine.resume(); return; }
    if (action === 'sub-out') { liveOut = id; renderSubs(); return; }
    if (action === 'sub-in') { if (liveOut) swapInMatch(liveOut, id); return; }
  }
  function install() {
    if (document.getElementById('nova-career-app')) return;
    engine = window.NovaCareerGame || null;
    shell = document.createElement('div'); shell.id = 'nova-career-app'; shell.hidden = true;
    shell.setAttribute('aria-label', 'Modo carreira');
    document.body.appendChild(shell);
    shell.addEventListener('click', rootClick);
    liveButton = document.createElement('button'); liveButton.id = 'nova-career-subs'; liveButton.hidden = true;
    liveButton.type = 'button'; liveButton.textContent = 'SUBS · 0/5'; liveButton.setAttribute('aria-label', 'Abrir substituições da carreira');
    document.body.appendChild(liveButton);
    liveButton.addEventListener('click', enginePauseForSubs);
    addPressureControl();
    const saved = load();
    if (saved) S = saved;
    if (engine) engine.onFulltime = onFulltime;
    mountMenuButton();
  }
  function mountMenuButton() {
    const root = $('#app');
    if (!root) return;
    const card = $('.match-card', root), play = $('[data-action="play"]', card || root);
    if (!card || !play || $('.career-launch-button', card)) return;
    const button = document.createElement('button');
    button.className = 'career-launch-button'; button.type = 'button';
    button.innerHTML = '<span class="career-launch-mark">C</span><span><b>MODO CARREIRA</b><small>3 divisões · mercado · promoções</small></span><i>›</i>';
    button.addEventListener('click', () => { if (!S) S = load(); shell.hidden = false; shell.classList.remove('career-result-open'); render(); });
    play.before(button);
  }
  function addPressureControl() {
    if (!engine) return;
    let root = $('.nova-app');
    if (!root) return setTimeout(addPressureControl, 250);
    if ($('#nova-career-press', root)) return;
    const button = document.createElement('button');
    button.id = 'nova-career-press'; button.className = 'career-press-button';
    button.type = 'button'; button.innerHTML = '<b>H</b><span>PRESSÃO</span>';
    button.title = 'Manter para chamar um colega a pressionar (H)';
    button.setAttribute('aria-label', 'Manter para chamar um colega a pressionar');
    root.appendChild(button);
    const press = value => { if (engine) engine.setPressure(value); button.classList.toggle('is-held', value); };
    button.addEventListener('pointerdown', e => { e.preventDefault(); button.setPointerCapture?.(e.pointerId); press(true); });
    for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) button.addEventListener(eventName, () => press(false));
    window.addEventListener('keydown', e => { if (e.code === 'KeyH' && !e.repeat && !e.target.closest?.('input,textarea,select,[contenteditable=true]')) press(true); });
    window.addEventListener('keyup', e => { if (e.code === 'KeyH') press(false); });
    window.addEventListener('blur', () => press(false));
  }
  function launchWhenReady() {
    if ($('#app .match-card')) mountMenuButton();
    if (window.NovaCareerGame) {
      engine = window.NovaCareerGame;
      if (engine.ready?.()) { install(); return; }
    }
    setTimeout(launchWhenReady, 200);
  }
  window.addEventListener('DOMContentLoaded', () => { S = load(); launchWhenReady(); });
  window.addEventListener('beforeunload', save);
})();
