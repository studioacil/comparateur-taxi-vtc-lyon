/**
 * Comparateur taxi / VTC – ACIL
 * Stockage des trajets proposés par les visiteurs pour l'onglet « Classements ».
 *
 * À coller dans Extensions > Apps Script d'un Google Sheets de l'ACIL, puis
 * Déployer > Nouveau déploiement > Application Web
 *   - Exécuter en tant que : moi
 *   - Qui a accès : Tout le monde
 * L'adresse obtenue (…/exec) va dans config.js, champ urlClassements.
 *
 * Ce qui est enregistré : nom de rue sans numéro, position arrondie à ~50 m,
 * état de la ZTL, temps et distances. Aucune adresse exacte, aucune IP, aucun identifiant.
 * Pour retirer un trajet : supprimer sa ligne dans l'onglet « trajets ».
 */

var SHEET = 'trajets';
var HEAD = ['enregistré le', 'départ', 'arrivée', 'départ lat', 'départ lon', 'arrivée lat', 'arrivée lon',
            'ZTL interdite', 'taxi min', 'VTC min', 'taxi km', 'VTC km'];
var TOP = 50;          // un trajet est gardé s'il entre dans le top 50 d'au moins un classement
var MAX_PER_MIN = 20;  // garde-fou contre les envois en rafale

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) { sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}

function rows_() {
  var sh = sheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, HEAD.length).getValues().filter(function (r) { return r[1] !== ''; }).map(function (r) {
    return { at: r[0], o: String(r[1]), d: String(r[2]), oc: [+r[3], +r[4]], dc: [+r[5], +r[6]],
             z: r[7] === true || r[7] === 'oui' || r[7] === 'TRUE', t0: +r[8], v0: +r[9], tkm: +r[10], vkm: +r[11] };
  });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return json_({ rows: rows_() });
}

var r4 = function (x) { return Math.round(x * 2000) / 2000; };
function key_(e) { return [r4(e.oc[0]), r4(e.oc[1]), r4(e.dc[0]), r4(e.dc[1]), e.z ? 1 : 0].join('|'); }
var MET = {
  pt: { f: function (e) { return (e.v0 - e.t0) / e.t0; }, min: 0.5 },
  mn: { f: function (e) { return e.v0 - e.t0; }, min: 0 },
  pk: { f: function (e) { return (e.vkm - e.tkm) / e.tkm; }, min: 0.5 },
  km: { f: function (e) { return e.vkm - e.tkm; }, min: 0 }
};

function clean_(s) {
  return String(s || '').replace(/[<>"]/g, '').replace(/^\s*\d+\s*(bis|ter)?\b\s*,?\s*/i, '').trim().slice(0, 70);
}
function num_(x, lo, hi) { x = +x; return isFinite(x) && x >= lo && x <= hi ? x : NaN; }
function inLyon_(p) { return p && isFinite(p[0]) && isFinite(p[1]) && p[0] > 45.68 && p[0] < 45.83 && p[1] > 4.75 && p[1] < 4.98; }

function doPost(e) {
  try {
    // garde-fou : nombre d'envois par minute
    var cache = CacheService.getScriptCache(), ck = 'n' + Math.floor(Date.now() / 60000), n = +(cache.get(ck) || 0);
    if (n >= MAX_PER_MIN) return json_({ ok: false, reason: 'trop de requêtes' });
    cache.put(ck, String(n + 1), 120);

    var x = JSON.parse(e.postData.contents);
    var t = {
      o: clean_(x.o), d: clean_(x.d),
      oc: [r4(+x.oc[0]), r4(+x.oc[1])], dc: [r4(+x.dc[0]), r4(+x.dc[1])], z: !!x.z,
      t0: num_(x.t0, 0.3, 60), v0: num_(x.v0, 0.3, 90), tkm: num_(x.tkm, 0.2, 25), vkm: num_(x.vkm, 0.2, 40)
    };
    // contrôles de vraisemblance
    if (!t.o || !t.d || !inLyon_(t.oc) || !inLyon_(t.dc)) return json_({ ok: false, reason: 'lieu' });
    if ([t.t0, t.v0, t.tkm, t.vkm].some(isNaN)) return json_({ ok: false, reason: 'valeurs' });
    var sT = t.tkm / (t.t0 / 60), sV = t.vkm / (t.v0 / 60);
    if (sT < 5 || sT > 60 || sV < 5 || sV > 60) return json_({ ok: false, reason: 'vitesse' });
    if (t.v0 - t.t0 <= 0.05 || t.v0 - t.t0 > 30 || t.vkm / t.tkm > 6) return json_({ ok: false, reason: 'écart' });

    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var all = rows_(), k = key_(t);
      if (all.some(function (r) { return key_(r) === k; })) return json_({ ok: true, already: true });
      var same = all.filter(function (r) { return r.z === t.z; });
      var enters = Object.keys(MET).some(function (m) {
        if (t.tkm < MET[m].min) return false;
        var v = same.filter(function (r) { return r.tkm >= MET[m].min; }).map(MET[m].f).sort(function (a, b) { return b - a; });
        return v.length < TOP || MET[m].f(t) > v[TOP - 1];
      });
      if (!enters) return json_({ ok: false, reason: 'hors classement' });
      sheet_().appendRow([new Date(), t.o, t.d, t.oc[0], t.oc[1], t.dc[0], t.dc[1], t.z ? 'oui' : 'non',
                          Math.round(t.t0 * 100) / 100, Math.round(t.v0 * 100) / 100,
                          Math.round(t.tkm * 100) / 100, Math.round(t.vkm * 100) / 100]);
      return json_({ ok: true });
    } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, reason: 'erreur' });
  }
}
