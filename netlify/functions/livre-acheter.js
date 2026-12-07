// Livre 1 « Tes affirmations positives, autrement », version numérique (Denis, 07/12/2026) :
// la page /le-livre envoie prénom, e-mail, accord et choix newsletter ; on ouvre le paiement Stripe.
// Le prix est fixé ICI (4,99 €), jamais par la page. Prix unique du livre numérique : le même partout (site, Kobo, Kindle).
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const PRIX = 499;
const nettoyer = (s, n) => (typeof s === 'string' ? s.trim().slice(0, n) : '');
const rep = (statusCode, o) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return rep(405, { erreur: 'methode' });
  let d;
  try { d = JSON.parse(event.body || '{}'); } catch { return rep(400, { erreur: 'demande' }); }
  if (nettoyer(d.piege, 10)) return rep(200, { ok: true });   // robots
  const email = nettoyer(d.email, 120).toLowerCase(), prenom = nettoyer(d.prenom, 40);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return rep(400, { erreur: 'email' });
  if (d.accord !== true) return rep(400, { erreur: 'accord' });   // accès immédiat + renonciation à la rétractation (L221-28)

  const meta = {
    produit: 'livre1',
    prenom,
    newsletter: d.newsletter === true ? 'oui' : 'non',
    accord_cgv: `Oui, le ${new Date().toISOString()}`,   // preuve gardée avec le paiement
  };
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],   // la carte inclut Apple Pay et Google Pay
      locale: 'fr',
      customer_email: email,
      metadata: meta,
      payment_intent_data: { metadata: meta, description: 'Livre numérique — Tes affirmations positives, autrement' },
      line_items: [{
        price_data: {
          currency: 'eur',
          product_data: {
            name: 'Tes affirmations positives, autrement',
            description: 'Livre numérique (lecture en ligne, EPUB, PDF), 5 séances audio et cahier d’exercices',
            images: ['https://frequence-positive.fr/livre/couverture.jpg'],
          },
          unit_amount: PRIX,
        },
        quantity: 1,
      }],
      success_url: `${process.env.URL}/livre/merci?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.URL}/le-livre#achat`,
    });
    return rep(200, { url: session.url });
  } catch (e) {
    console.error('livre-acheter', e);
    return rep(500, { erreur: 'stripe' });
  }
};
