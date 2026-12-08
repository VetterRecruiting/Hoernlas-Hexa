// Legt die D1-Datenbanken der Bestenliste an (falls sie fehlen) und bindet
// sie als "DB" an das Pages-Projekt: eine für live, eine für Vorschauen,
// damit Tests in der Vorschau nicht in der echten Bestenliste landen.
// Läuft im Deploy-Workflow vor dem Deploy. Die Tabellen legt die Funktion
// selbst an (functions/api/bestenliste.js).
//
// Braucht am Token zusätzlich "Account > D1 > Edit".
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: konto, PAGES_PROJEKT: projekt } = process.env;
if (!token || !konto || !projekt) {
  console.error('CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID und PAGES_PROJEKT müssen gesetzt sein.');
  process.exit(1);
}

const basis = `https://api.cloudflare.com/client/v4/accounts/${konto}`;

async function api(pfad, methode = 'GET', inhalt) {
  const r = await fetch(basis + pfad, {
    method: methode,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: inhalt ? JSON.stringify(inhalt) : undefined,
  });
  const daten = await r.json().catch(() => ({}));
  if (!r.ok || daten.success === false) {
    const grund = (daten.errors || []).map((f) => `${f.code} ${f.message}`).join('; ') || r.statusText;
    throw new Error(`${methode} ${pfad}: ${r.status} ${grund}`);
  }
  return daten.result;
}

async function datenbank(name) {
  const vorhanden = await api(`/d1/database?name=${encodeURIComponent(name)}&per_page=50`);
  const treffer = vorhanden.find((d) => d.name === name);
  if (treffer) return treffer.uuid;
  console.log(`Datenbank ${name} fehlt, wird angelegt.`);
  const neu = await api('/d1/database', 'POST', { name, primary_location_hint: 'weur' });
  return neu.uuid;
}

const live = await datenbank(`${projekt}-bestenliste`);
const vorschau = await datenbank(`${projekt}-bestenliste-vorschau`);

await api(`/pages/projects/${projekt}`, 'PATCH', {
  deployment_configs: {
    production: { d1_databases: { DB: { id: live } } },
    preview: { d1_databases: { DB: { id: vorschau } } },
  },
});
console.log('Bestenliste: Datenbanken vorhanden und an das Projekt gebunden.');
