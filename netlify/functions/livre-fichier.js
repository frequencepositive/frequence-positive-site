// Livre 1 numérique : remet les fichiers protégés (pages du livre, texte, EPUB, PDF) à qui a une clé d'acheteur
// (Denis, 07/12/2026). Les fichiers sont dans /livre-prive, inclus dans la fonction et bloqués en accès direct (netlify.toml).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const secret = () => crypto.createHash('sha256').update('fp-livre1|' + process.env.STRIPE_SECRET_KEY).digest();
const signer = (id) => crypto.createHmac('sha256', secret()).update(id).digest('base64url').slice(0, 24);
function cleValide(cle) {
  const m = /^(cs_[A-Za-z0-9_]{10,200})\.([A-Za-z0-9_-]{24})$/.exec(cle || '');
  if (!m) return false;
  const a = Buffer.from(signer(m[1])), b = Buffer.from(m[2]);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const TYPES = { webp: 'image/webp', json: 'application/json; charset=utf-8', epub: 'application/epub+zip', pdf: 'application/pdf' };
const NOM = { 'livre.epub': 'Tes affirmations positives, autrement.epub', 'livre.pdf': 'Tes affirmations positives, autrement.pdf' };
const AUTORISES = /^(chapitres\.json|livre\.epub|livre\.pdf|pages\/(p\d{3}|couverture|garde|dos)\.webp)$/;

function trouver(f) {
  // les fichiers inclus gardent leur chemin depuis la racine du dépôt ; on essaie les emplacements possibles
  for (const base of [process.env.LAMBDA_TASK_ROOT, process.cwd(), __dirname, path.join(__dirname, '..'), path.join(__dirname, '../..')].filter(Boolean)) {
    const p = path.join(base, 'livre-prive', f);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  // contrôle après mise en ligne : les fichiers sont-ils bien inclus ? (ne dit rien d'autre)
  if (q.f === 'verif') return { statusCode: 200, headers: { 'Content-Type': 'text/plain' }, body: trouver('livre.epub') && trouver('pages/p130.webp') ? 'ok' : 'absent' };
  if (!cleValide(q.cle)) return { statusCode: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: 'Lien d’accès non valable. Écrivez-nous : hello@frequence-positive.fr' };
  const f = String(q.f || '');
  if (!AUTORISES.test(f)) return { statusCode: 404, body: 'Fichier inconnu' };
  const p = trouver(f);
  if (!p) { console.error('livre-fichier : introuvable', f, __dirname, process.cwd()); return { statusCode: 404, body: 'Fichier introuvable' }; }
  const ext = f.split('.').pop(), corps = fs.readFileSync(p);
  const headers = { 'Content-Type': TYPES[ext], 'Cache-Control': 'private, max-age=86400', 'X-Robots-Tag': 'noindex' };
  if (NOM[f]) headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(NOM[f])}`;
  return ext === 'json'
    ? { statusCode: 200, headers, body: corps.toString('utf-8') }
    : { statusCode: 200, headers, body: corps.toString('base64'), isBase64Encoded: true };
};
