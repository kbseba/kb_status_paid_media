/* Hub Paid Media · núcleo compartido: fechas, reglas de negocio, nav y footer.
   Todo lo que se muestra se calcula acá desde los datos; nada de totales escritos a mano. */
(function () {
  const RAW = window.KE_RAW;
  const TZ = 'America/Argentina/Buenos_Aires';

  // ---------- Configuración ----------
  const SESSION = { name: 'Boni', person: 'Emilio', initials: 'BO' }; // en el sitio real sale del login de Google
  const PEOPLE = ['Camila', 'Sebas', 'Facu', 'Santi', 'Caro', 'Emilio'];
  const ANALYSTS = ['Camila', 'Sebas', 'Facu', 'Santi', 'Caro'];
  const WEIGHT = { 0: 2, 1: 1, 2: 1, 3: 0.5 };
  const OBJ_HOURS = 890.4;
  const FULL_MONTH_CAP = 168;
  const FERIADOS = ['2026-11-23', '2026-12-07', '2026-12-08', '2026-12-25'];
  const KB_STATUS_URL = 'https://l10.krab-e.space/';
  const DATABASE_URL = 'https://docs.google.com/spreadsheets/d/1vdjqvFH1zHujLuToai9pngtrBKwTeioqQvSDtKcABxU/edit';
  const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // Meses con datos. hoursKey apunta a KE_RAW.hours; cutoff = último día con calendario leído.
  const MONTHS = {
    '2026-11': { hoursKey: 'nov', closed: true },
    '2026-12': { hoursKey: 'dic', closed: false, cutoff: '2026-12-15', ausencias: { Santi: 3 } }
  };
  // Referencia del mes anterior al primero con datos (planilla manual de octubre).
  const HOURS_OCT = { i: 151.65, e: 83.25, o: 670.09 };

  // Detecciones automáticas (Gmail) y correcciones manuales de Boni, con fecha ISO completa.
  const GANTT_AUTO = {
    '2026-11': { rep: 'pending', mp: { '*': { manual: true, note: 'confirmado por Boni' } } },
    '2026-12': {
      rep: {
        'Rey Ferretero': '2026-12-01', 'Colombraro': '2026-12-02', 'Regina': '2026-12-03',
        'Lucky Brand': '2026-12-09', 'Oxford Polo': '2026-12-09', 'El Burgues': '2026-12-11',
        'Tienda Mi Pañal': '2026-12-14', 'UMMA': '2026-12-16', 'Marian Todo Organizado': '2026-12-16',
        'ArteBA': { manual: true, note: 'confirmado por Boni' }, 'Garzón García': { manual: true, note: 'confirmado por Boni' }
      },
      mp: {}
    }
  };

  // ---------- Fechas ----------
  const pad = (n) => String(n).padStart(2, '0');
  function todayISO() {
    const q = new URLSearchParams(location.search).get('hoy');
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  const monthKey = (iso) => iso.slice(0, 7);
  const daysIn = (mk) => { const [y, m] = mk.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
  const shiftMonth = (mk, d) => { const [y, m] = mk.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + d, 1)); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1); };
  const monthName = (mk) => MONTH_NAMES[Number(mk.slice(5)) - 1];
  const monthLabel = (mk) => { const n = monthName(mk); return n[0].toUpperCase() + n.slice(1) + ' ' + mk.slice(0, 4); };
  const weekday = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay(); // 0 domingo
  function businessDays(fromISO, toISO) {
    let n = 0; const d = new Date(fromISO + 'T12:00:00Z'), end = new Date(toISO + 'T12:00:00Z');
    while (d <= end) { const iso = d.toISOString().slice(0, 10), w = d.getUTCDay(); if (w !== 0 && w !== 6 && !FERIADOS.includes(iso)) n++; d.setUTCDate(d.getUTCDate() + 1); }
    return n;
  }
  const fmtDM = (iso) => Number(iso.slice(8)) + '/' + Number(iso.slice(5, 7));

  // ---------- Números ----------
  const fm = (n, d) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: d === undefined ? 1 : d, maximumFractionDigits: d === undefined ? 1 : d });
  const money = (v) => { if (v === null || v === undefined) return '—'; if (v >= 1e6) return '$' + fm(v / 1e6, 1) + ' M'; if (v >= 1e3) return '$' + Math.round(v / 1e3) + ' K'; return '$' + v; };
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Cuentas y carga ----------
  const ACCOUNTS = RAW.accounts.slice();
  function load(person) {
    const est = ACCOUNTS.filter((a) => a.est === person), imp = ACCOUNTS.filter((a) => a.imp === person);
    const distinct = ACCOUNTS.filter((a) => a.est === person || a.imp === person);
    const tiers = [0, 0, 0, 0]; distinct.forEach((a) => tiers[a.tier]++);
    return { est: sum(est, (a) => WEIGHT[a.tier]), imp: sum(imp, (a) => WEIGHT[a.tier]), accounts: distinct, tiers: tiers, both: distinct.filter((a) => a.est === person && a.imp === person).length };
  }

  // ---------- Horas ----------
  function hoursMonth(mk) {
    const cfg = MONTHS[mk]; if (!cfg) return null;
    const people = RAW.hours[cfg.hoursKey];
    const per = {}; const tot = { i: 0, e: 0, o: 0 }; const byAcc = {};
    PEOPLE.forEach((p) => {
      const rows = people[p] || []; const s = { i: 0, e: 0, o: 0 };
      rows.forEach((r) => { s.i += r.i; s.e += r.e; s.o += r.o; const a = byAcc[r.c] = byAcc[r.c] || { i: 0, e: 0, o: 0 }; a.i += r.i; a.e += r.e; a.o += r.o; });
      tot.i += s.i; tot.e += s.e; tot.o += s.o; per[p] = { rows: rows, ...s, t: s.i + s.e + s.o };
    });
    const T = tot.i + tot.e + tot.o;
    // Capacidad: mes cerrado = 168 hs × dedicación; mes en curso = 8 hs × días hábiles hasta el corte, menos ausencias.
    const cap = {};
    PEOPLE.forEach((p) => {
      if (cfg.closed) cap[p] = FULL_MONTH_CAP;
      else cap[p] = 8 * Math.max(0, businessDays(mk + '-01', cfg.cutoff) - ((cfg.ausencias || {})[p] || 0));
    });
    return { mk: mk, cfg: cfg, per: per, tot: tot, T: T, byAcc: byAcc, cap: cap };
  }

  // ---------- Gantt ----------
  const MANUAL_KEY = 'ke-hub-gantt-ticks';
  const readTicks = () => { try { return JSON.parse(localStorage.getItem(MANUAL_KEY)) || {}; } catch (e) { return {}; } };
  const writeTicks = (t) => localStorage.setItem(MANUAL_KEY, JSON.stringify(t));
  function hitosFor(mk) {
    return [
      { id: 'kb', name: 'Carga de KB Status', short: 'Carga KB', day: 1, auto: false },
      { id: 'rep', name: 'Reportes enviados (' + monthName(shiftMonth(mk, -1)) + ')', short: 'Reportes ' + monthName(shiftMonth(mk, -1)).slice(0, 3), day: 10, auto: true },
      { id: 'mp', name: 'Envío de Media Plan ' + monthName(shiftMonth(mk, 1)), short: 'Media Plan ' + monthName(shiftMonth(mk, 1)).slice(0, 3), day: 25, auto: true },
      { id: 'piezas', name: 'Pedido de piezas', short: 'Piezas', day: 27, auto: false }
    ];
  }
  // Estado de una celda cuenta × hito: { on, late, pending, date, manual, note }
  function cellState(mk, h, acc, ticks) {
    if (!h.auto) return { on: !!(((ticks[mk] || {})[h.id] || {})[acc]) };
    const src = (GANTT_AUTO[mk] || {})[h.id];
    if (src === 'pending') return { on: false, pending: true };
    const v = src ? (src[acc] || src['*']) : null;
    if (!v) return { on: false };
    if (typeof v === 'object') return { on: true, manual: true, note: v.note };
    const due = mk + '-' + pad(h.day);
    return { on: true, date: v, late: v > due };
  }
  function gantt(mk, today) {
    const ticks = readTicks();
    const tmk = monthKey(today);
    const todayDay = tmk === mk ? Number(today.slice(8)) : (tmk > mk ? 99 : 0); // 99 = mes ya pasado
    let late = 0;
    const hitos = hitosFor(mk).map((h) => {
      const cells = ACCOUNTS.map((a) => cellState(mk, h, a.n, ticks));
      const pending = cells.length && cells.every((c) => c.pending);
      const done = cells.filter((c) => c.on).length, lateN = cells.filter((c) => c.late).length;
      let status, cls, mk2;
      if (pending) { status = 'Cuenta desde diciembre'; cls = 'ke-c-neutral'; mk2 = 'nx'; }
      else if (done === ACCOUNTS.length) { status = 'Cumplido'; cls = 'ke-c-ok'; mk2 = 'ok'; }
      else if (h.day < todayDay) { status = 'Atrasado'; cls = 'ke-c-danger'; mk2 = 'bad'; late++; }
      else if (h.day === todayDay) { status = 'Vence hoy'; cls = 'ke-c-accent'; mk2 = 'hoy'; }
      else { const n = h.day - todayDay; status = 'Faltan ' + n + (n === 1 ? ' día' : ' días'); cls = 'ke-c-neutral'; mk2 = 'nx'; }
      return { ...h, done: done, lateN: lateN, pending: pending, status: status, cls: cls, mark: mk2, cells: cells };
    });
    return { mk: mk, hitos: hitos, late: late, todayDay: todayDay, ticks: ticks };
  }

  // ---------- Media plan ----------
  function plan(mk) {
    const rows = (RAW.plan || {})[mk]; if (!rows) return null;
    const byName = {}; rows.forEach((r) => { byName[r.n] = r; });
    const list = ACCOUNTS.map((a) => {
      const r = byName[a.n];
      const empty = (x) => x === null || x === undefined;
      const st = (!r || [r.meta, r.goog, r.fact, r.ord, r.acos].every(empty)) ? 'miss' : (empty(r.meta) && empty(r.goog) && empty(r.fact)) ? 'noobj' : 'ok';
      return { n: a.n, est: a.est, meta: r ? r.meta : null, goog: r ? r.goog : null, fact: r ? r.fact : null, ord: r ? r.ord : null, acos: r ? r.acos : null, st: st };
    });
    const c = { ok: 0, noobj: 0, miss: 0 }; list.forEach((r) => c[r.st]++);
    return { rows: list, count: c, meta: sum(list, (r) => r.meta || 0), goog: sum(list, (r) => r.goog || 0), fact: sum(list, (r) => r.fact || 0) };
  }

  // ---------- Clima (vista previa: se guarda en este navegador) ----------
  const CLIMA_KEY = 'ke-hub-clima';
  const readClima = () => { try { return JSON.parse(localStorage.getItem(CLIMA_KEY)) || []; } catch (e) { return []; } };
  const addClima = (rec) => { const a = readClima(); a.push(rec); localStorage.setItem(CLIMA_KEY, JSON.stringify(a)); };
  const level = (avg) => avg === null ? { dot: '', label: 'Sin datos', bar: '' } : avg >= 3.5 ? { dot: 'g', label: 'Verde', bar: 'cg' } : avg > 2.5 ? { dot: 'a', label: 'Ámbar', bar: '' } : { dot: 'r', label: 'Rojo', bar: 'cr' };

  // ---------- Layout ----------
  function chrome(active) {
    const tabs = [['index.html', 'Hub'], ['gantt.html', 'Gantt'], ['mediaplan.html', 'Media Plan'], ['equipo.html', 'Clima del equipo']];
    const nav = document.createElement('nav'); nav.className = 'ke-nav'; nav.setAttribute('aria-label', 'Secciones del hub');
    nav.innerHTML = '<a class="ke-nav-logo" href="index.html"><img src="assets/logo.png" alt="Krab-e"><div class="ke-wm"><b>KRAB-E</b><span>Hub Paid Media</span></div></a>' +
      tabs.map((t) => '<a class="ke-nav-tab' + (t[0] === active ? ' active' : '') + '" href="' + t[0] + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('') +
      '<a class="ke-nav-tab" href="' + KB_STATUS_URL + '" target="_blank" rel="noopener">KB Status ↗</a>' +
      '<div class="ke-grow"></div><div class="ke-user"><div class="ke-av" aria-hidden="true">' + SESSION.initials + '</div>' + SESSION.name + '</div>';
    document.body.prepend(nav);
    const ft = document.createElement('footer'); ft.className = 'ke-footer';
    ft.innerHTML = '<img src="assets/logo.png" alt="" style="width:28px;height:28px;opacity:.7"><div>Hub Paid Media · Krab-e · Vista previa</div><img src="assets/crab.png" alt="" style="width:32px;height:32px;opacity:.2">';
    document.body.append(ft);
  }

  window.KE = { SESSION, PEOPLE, ANALYSTS, WEIGHT, OBJ_HOURS, FULL_MONTH_CAP, MONTHS, HOURS_OCT, KB_STATUS_URL, DATABASE_URL, ACCOUNTS,
    todayISO, monthKey, daysIn, shiftMonth, monthName, monthLabel, weekday, businessDays, fmtDM, pad,
    fm, money, sum, esc, load, hoursMonth, gantt, readTicks, writeTicks, plan, readClima, addClima, level, chrome };
})();
