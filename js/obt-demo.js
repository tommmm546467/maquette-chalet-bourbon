/* Chalet Bourbon (Lamastre) : données de démonstration pour le panneau de réservation OBT.
 *
 * Le panneau est le vrai script de l'application (obt-gestion.com/blocks/obt-booking.js), le même que sur un site
 * livré. L'hôte n'a pas de compte dans l'application : ce fichier répond à sa place, dans le navigateur, pour une
 * adresse factice (DEMO_API). Rien n'est lu dans l'application, rien n'y est écrit ; la demande finale n'est envoyée nulle part.
 *
 * Ce qu'on loue : le Chalet (3 personnes), l'Annexe (jusqu'à 5) et les deux ensemble (8), au 2 bis rue des Jardins à Lamastre.
 * Les tarifs sont ceux que publie l'office de tourisme du Pays de Lamastre (00-Matière.md) ; ceux de l'été 2027 ne sont pas
 * encore publiés : on reprend ceux de 2026, à confirmer au rendez-vous. Les dates prises sont des exemples.
 *  - Le Chalet : 75 € la nuit en mai, juin et septembre, 85 € en juillet et août, 3 nuits au minimum ; l'hiver (1er janvier au
 *    20 mars), 400 € la semaine, soit 57,14 € la nuit ; 15 € de plus par nuit à partir de la 3e personne ; ménage compris.
 *  - L'Annexe : 49 € la nuit pour 1 personne, 63 € pour 2, 10 € par personne en plus.
 *  - Les deux ensemble : 150 € la nuit (« Forfait Chalet + annexe »).
 *  Linge (draps et serviettes) en option : 10 €. Taxe de séjour en plus (affichée dans les conditions, sans montant : non publié).
 *  Fermetures : le Chalet du 21 mars au 2 mai et du 1er octobre au 31 décembre ; l'Annexe et les deux ensemble hors du 3 mai au 30 septembre.
 */
(function () {
  "use strict";
  var DEMO_API = "https://demo-chalet-bourbon.obt.invalid";
  var DEMO_ENVOI = "https://demo-chalet-bourbon.obt.invalid/envoi";

  var JOUR = 86400000;
  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var date = function (s) { return new Date(s + "T00:00:00Z"); };
  var auj = new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  var an = auj.getUTCFullYear();

  var IMG = "assets/img/";
  var LOGEMENTS = [
    { id: "chalet", name: "Le Chalet", kind: "gite", capacity: 3, minNights: 3, contains: [], image: IMG + "chalet-fleurs.jpg",
      note: "Pour 3 personnes : un grand espace tout en bois (cuisine, véranda, mezzanine), une chambre au lit de 160 cm et un lit simple, le jardin clos" },
    { id: "annexe", name: "L'Annexe", kind: "gite", capacity: 5, minNights: 1, contains: [], image: IMG + "annexe-terrasse-jardin.jpg",
      note: "Jusqu'à 5 personnes : une cabane de bois de 18 m², une chambre pour deux, trois lits simples en mezzanine, une cuisine d'été et une terrasse" },
    { id: "ensemble", name: "Le Chalet et l'Annexe", kind: "gite", capacity: 8, minNights: 3, contains: ["chalet", "annexe"], image: IMG + "jardin-pelouse.jpg",
      note: "Les deux hébergements ensemble, dans le même jardin : jusqu'à 8 personnes" },
  ];
  var byId = function (id) { return LOGEMENTS.filter(function (l) { return l.id === id; })[0]; };

  // fermetures publiées, sur l'année en cours et la suivante
  function fermetures(id) {
    var r = [];
    [an, an + 1].forEach(function (y) {
      if (id === "chalet") r.push({ start: y + "-03-21", end: y + "-05-03" }, { start: y + "-10-01", end: (y + 1) + "-01-01" });
      else r.push({ start: y + "-01-01", end: y + "-05-03" }, { start: y + "-10-01", end: (y + 1) + "-01-01" });
    });
    return r;
  }
  // dates prises : des exemples (le calendrier de l'hôte les remplacera à la mise en service)
  var y = auj.getUTCMonth() > 8 ? an + 1 : an;
  var PRIS = {
    chalet: [{ start: y + "-07-11", end: y + "-07-25" }, { start: y + "-08-08", end: y + "-08-15" }],
    annexe: [{ start: y + "-06-12", end: y + "-06-14" }, { start: y + "-07-18", end: y + "-07-22" }],
  };
  PRIS.ensemble = PRIS.chalet.concat(PRIS.annexe);
  var occupe = function (id) { return fermetures(id).concat(PRIS[id] || []).filter(function (x) { return x.end > iso(auj); }); };

  var OPTIONS = [{ id: "linge", name: "Forfait draps et serviettes", priceCents: 1000, unit: "sejour", logementIds: ["chalet", "annexe", "ensemble"],
    appliesTo: "all", minGuests: null, minNights: null, included: false, mandatory: false, maxGuests: null, maxNights: null,
    periodStart: null, periodEnd: null, includedGuests: null, adultsOnly: false }];

  var CONDITIONS = [
    { id: "exemple", title: "Démonstration", body: "Les tarifs sont ceux publiés par l'office de tourisme (été 2026, à confirmer pour 2027) ; les dates prises sont des exemples." },
    { id: "menage", title: "Ménage", body: "Compris au Chalet. À l'Annexe, merci de laisser les lieux propres en partant." },
    { id: "linge", title: "Linge", body: "Forfait draps et serviettes en option : 10 € par séjour." },
    { id: "taxe", title: "Taxe de séjour", body: "En plus du séjour." },
    { id: "paiement", title: "Paiement", body: "Virement, chèque ou espèces." },
  ];
  var QUESTIONS = [
    { id: "velo", label: "Venez-vous à vélo ? Combien de vélos ?" },
    { id: "heure", label: "À quelle heure pensez-vous arriver ?" },
  ];

  var nuits = function (a, b) { return Math.round((date(b) - date(a)) / JOUR); };
  var chevauche = function (a, b, r) { return a < r.end && r.start < b; };
  var libre = function (l, a, b) { return !occupe(l.id).some(function (r) { return chevauche(a, b, r); }); };

  // prix d'une nuit selon l'hébergement, la date et le nombre de personnes
  // l'hiver, la semaine du Chalet coûte 400 € : la k-ième nuit vaut la part de la semaine qui lui revient (sept nuits = 400 € tout rond)
  function prixNuit(l, j, g, k) {
    var m = date(j).getUTCMonth() + 1;
    if (l.id === "ensemble") return 15000;
    if (l.id === "annexe") return g <= 1 ? 4900 : 6300 + Math.max(0, g - 2) * 1000;
    var r = k % 7, base = m <= 3 ? Math.round(40000 * (r + 1) / 7) - Math.round(40000 * r / 7) : (m === 7 || m === 8) ? 8500 : 7500;
    return base + Math.max(0, g - 2) * 1500;
  }
  function prixNuits(l, a, b, g) {
    var n = nuits(a, b), t = [];
    for (var i = 0; i < n; i++) { var j = iso(new Date(date(a).getTime() + i * JOUR)); t.push({ date: j, priceCents: prixNuit(l, j, g, i) }); }
    return t;
  }
  var somme = function (t) { return t.reduce(function (s, x) { return s + x.priceCents; }, 0); };

  // le Chalet l'hiver (1er janvier au 20 mars) : 6 nuits au minimum, comme les deux ensemble à ces dates
  function minPour(l, a) {
    var hiver = a && date(a).getUTCMonth() + 1 <= 3 && (l.id === "chalet" || l.contains.indexOf("chalet") >= 0);
    return hiver ? 6 : l.minNights;
  }

  function planning() {
    return { hidden: false, today: iso(auj), privacyUrl: null, questions: QUESTIONS, conditions: CONDITIONS, options: OPTIONS,
      logements: LOGEMENTS.map(function (l) {
        return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
          minNights: l.minNights, minStays: [], contains: l.contains, occupied: occupe(l.id) };
      }) };
  }

  function disponibilites(p) {
    var a = p.get("start"), b = p.get("end"), g = +p.get("guests") || 1, n = nuits(a, b);
    return { hidden: false, nights: n, guests: g, logements: LOGEMENTS.map(function (l) {
      var ok = libre(l, a, b), mini = minPour(l, a), assez = n >= mini;
      return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href,
        fits: g <= l.capacity, minNights: mini, available: ok && assez,
        reason: !ok ? "occupe" : !assez ? "nuits_minimum" : g > l.capacity ? "places" : null,
        accommodationCents: ok && assez ? somme(prixNuits(l, a, b, Math.min(g, l.capacity))) : null };
    }) };
  }

  function devis(p) {
    var ids = (p.get("logement") || "").split(",").filter(Boolean), a = p.get("start"), b = p.get("end");
    var g = +p.get("guests") || 1, enfants = +p.get("children") || 0, n = nuits(a, b);
    var choisis = ids.map(byId).filter(Boolean);
    var dispo = choisis.length > 0 && choisis.every(function (l) { return libre(l, a, b) && n >= minPour(l, a); });
    var places = choisis.reduce(function (s, l) { return s + l.capacity; }, 0);
    var reste = g, lignes = [], nuitees = {};
    choisis.forEach(function (l) {
      var ici = Math.min(reste, l.capacity); reste -= ici;
      var t = prixNuits(l, a, b, Math.max(1, ici));
      t.forEach(function (x) { nuitees[x.date] = (nuitees[x.date] || 0) + x.priceCents; });
      lignes.push({ id: l.id, name: l.name, accommodationCents: somme(t) });
    });
    var hebergement = lignes.reduce(function (s, x) { return s + x.accommodationCents; }, 0);
    var voulues = {};
    (p.get("options") || "").split(",").filter(Boolean).forEach(function (t) { var x = t.split(":"); voulues[x[0]] = +x[1] || 1; });
    var extras = [];
    OPTIONS.filter(function (o) { return voulues[o.id]; }).forEach(function (o) {
      var q = o.unit === "personne" ? g : 1;
      extras.push({ id: o.id, name: o.name, unit: o.unit, quantity: q, unitPriceCents: o.priceCents, totalCents: o.priceCents * q });
    });
    var total = hebergement + extras.reduce(function (s, x) { return s + x.totalCents; }, 0);
    var min = choisis.reduce(function (m, l) { return Math.max(m, minPour(l, a)); }, 1);
    return { hidden: false, available: dispo && g <= places, nights: n, guests: g, children: enfants, minNights: min, capacity: places,
      nightly: Object.keys(nuitees).sort().map(function (d) { return { date: d, priceCents: nuitees[d] }; }),
      lines: lignes, accommodationCents: hebergement, extras: extras, totalCents: total };
  }

  var repondre = function (corps) {
    return Promise.resolve(new Response(JSON.stringify(corps), { status: 200, headers: { "Content-Type": "application/json" } }));
  };
  var vraiFetch = window.fetch.bind(window);
  window.fetch = function (entree, init) {
    var url = typeof entree === "string" ? entree : entree && entree.url;
    if (!url || url.indexOf(DEMO_API) !== 0) return vraiFetch(entree, init);
    var u = new URL(url);
    if (url.indexOf(DEMO_ENVOI) === 0 || /\/requests$/.test(u.pathname)) return repondre({ success: true, demo: true });
    if (/\/image\//.test(u.pathname)) return vraiFetch(entree, init);
    if (/\/planning$/.test(u.pathname)) return repondre(planning());
    if (/\/availability$/.test(u.pathname)) return repondre(disponibilites(u.searchParams));
    if (/\/quote$/.test(u.pathname)) return repondre(devis(u.searchParams));
    return Promise.resolve(new Response("{}", { status: 404 }));
  };
})();
