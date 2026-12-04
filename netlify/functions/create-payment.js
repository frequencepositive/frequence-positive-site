const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycbxs-2ucxLHS3JZlDrEg3V9GoctPvw1ff0qqsjdTgB57MpsiPVwAgqPbZZW4lTqqhXSmFw/exec';
const NEWSLETTER_SHEET_URL = 'https://script.google.com/macros/s/AKfycbzEP480vDzHSnWViji1hiEHnvVfK7X0kcfQ8xJPzFn9jaXMmVR_lICRnz3JKIbEl0_kvQ/exec';

// Prix acceptés, en centimes (30/11/2026) : la page envoie un montant, le serveur refuse tout ce qui n'est pas un vrai prix.
// À METTRE À JOUR ICI quand un prix change sur une page de commande, sinon la commande est refusée.
const PRIX = {
  'Votre séance': [4990, 3990],                  // la-seance ; ambassadeur et guide
  'Le programme trois séances': [11900, 9990],   // le-programme ; ambassadeur
};
const EXPRESS = 790;

function prixValide(amount, commande) {
  const offre = commande && (commande.offre && commande.offre !== '—' ? commande.offre : commande.duree);
  const prix = Object.prototype.hasOwnProperty.call(PRIX, offre) ? PRIX[offre] : [];
  const supplement = commande && commande.delai === 'express' ? EXPRESS : 0;
  return Number.isInteger(amount) && prix.some((x) => x + supplement === amount);
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { amount, email, prenom, nom, description, commande, moyen, retour } = JSON.parse(event.body);
    // « Retour » depuis Stripe : la page de commande d'où l'on vient (sa dernière étape), sinon l'accueil (Denis, 03/12/2026)
    const pageRetour = typeof retour === 'string' && /^\/[a-z0-9-]+\.html\?reprise=1$/.test(retour) ? retour : '/';

    if (!prixValide(amount, commande)) {
      console.error('Prix refusé', amount, commande && commande.offre, commande && commande.duree, commande && commande.delai);
      return { statusCode: 400, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'Prix incorrect' }) };
    }
    commande.prix_total = (amount / 100).toFixed(2) + ' €';   // le vrai montant, pas le texte envoyé par la page

    // 1. Créer la Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      // « Payer en 3 fois » choisi sur la page : on va directement sur Klarna (Denis, 03/12/2026)
      payment_method_types: moyen === 'klarna' ? ['klarna'] : ['card', 'klarna'],
      mode: 'payment',
      customer_email: email,
      // Accord du client (CGV, début immédiat, renonciation à la rétractation) : preuve gardée avec le paiement
      metadata: { accord_cgv: commande && commande.accord_cgv === 'Oui' ? `Oui, le ${new Date().toISOString()}` : 'Non',
        // Cadeau de Noël : mark-buyer.js range l'acheteur dans la liste Brevo 38 (retirée des rappels du 11 et du 18)
        ...(commande && commande.ambassadeur === 'Noël 2026' ? { noel: '2026' } : {}) },
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: 'Fréquence Positive — Séance Personnalisée',
              description: description || `Commande de ${prenom} ${nom}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.URL}/confirmation.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.URL}${pageRetour}`,
    });

    // 2. Envoyer au Google Sheet
    if (commande) {
      const now = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
      await fetch(GOOGLE_SHEET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: now,
          prenom: prenom,
          nom: nom,
          email: email,
          telephone: commande.telephone || '—',
          pour_qui: commande.pour_qui || '—',
          prenom_auditeur: commande.prenom_auditeur || '—',
          genre: commande.genre || '—',
          tutoiement: commande.tutoiement || '—',
          guide: commande.guide || '—',
          duree: commande.duree || '—',
          affirmations: commande.affirmations || '—',
          redaction: commande.redaction || '—',
          texte_affirmations: commande.texte_affirmations || '—',
          sub_besoin: commande.sub_besoin || '—',
          message_libre: commande.message_libre || '—',
          ambiance: commande.ambiance || '—',
          delai: commande.delai || '—',
          prix_total: commande.prix_total || '—',
          optin_comms: commande.optin_comms || 'Non',
          optin_newsletter: commande.optin_newsletter || 'Non',
        }),
      });
    }

    // 3. Envoyer au Google Sheet Newsletter si optin coché
    if (commande && commande.optin_comms === 'Oui') {
      const now = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
      await fetch(NEWSLETTER_SHEET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: now,
          prenom: prenom,
          nom: nom,
          email: email,
          telephone: commande.telephone || '—',
          optin_comms: commande.optin_comms,
        }),
      });
    }

    // 4. Envoyer email via Resend
    if (commande && process.env.RESEND_API_KEY) {
      const now = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
      const lignes = [
        `👤 CLIENT`,
        `Prénom : ${prenom}`,
        `Nom : ${nom}`,
        `Email : ${email}`,
        `Téléphone : ${commande.telephone || '—'}`,
        ``,
        `🎵 DÉTAILS DE LA SÉANCE`,
        `Pour qui : ${commande.pour_qui}`,
        `Prénom auditeur : ${commande.prenom_auditeur}`,
        `Genre : ${commande.genre}`,
        `Tutoiement : ${commande.tutoiement}`,
        `Guide : ${commande.guide}`,
        `Durée : ${commande.duree}`,
        `Affirmations : ${commande.affirmations}`,
        `Rédaction : ${commande.redaction}`,
        `Affirmations rédigées : ${commande.texte_affirmations || '—'}`,
        `Respiration : ${commande.respiration}`,
        `Effet vocal : ${commande.vocal}`,
        `Sous-titres : ${commande.soustitres}`,
        `Domaine : ${commande.domaine || '—'}`,
        `Sous-thème : ${commande.sub_besoin || '—'}`,
        ``,
        `🎁 CADEAU`,
        `Façon de l'offrir : ${commande.mode_cadeau || '—'}`,
        `Envoi le 25/12 à : ${commande.email_destinataire || '—'}`,
        `De la part de : ${commande.de_la_part_de || '—'}`,
        `Petit mot : ${commande.message_cadeau || '—'}`,
        `Photo : ${commande.photo_cadeau || '—'}`,
        `Tarif : ${commande.tarif_special || 'normal'}`,
        ``,
        `💬 MESSAGE DU CLIENT`,
        `${commande.message_libre || '(aucun message)'}`,
        ``,
        `🎧 AMBIANCE SONORE`,
        `Ambiance : ${commande.ambiance}`,
        `Délai : ${commande.delai}`,
        ``,
        `💰 TOTAL : ${commande.prix_total}`,
        `Paiement : ${commande.paiement || 'En une fois'}`,
        `Newsletter : ${commande.optin_comms || 'Non'}`,
        `Commande reçue le : ${now}`,
      ].join('\n');

      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'Frequence Positive <onboarding@resend.dev>',
          to: ['denismagine06@gmail.com'],
          subject: `${commande.ambassadeur === 'Noël 2026' ? '🎄 CADEAU DE NOËL — ' : ''}Nouvelle commande — ${prenom} ${nom} — ${commande.prix_total}`,
          text: lignes,
        }),
      });
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: session.url }),
    };

  } catch (error) {
    console.error('Erreur:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error.message }),
    };
  }
};
