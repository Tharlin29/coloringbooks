import crypto from 'crypto';
import admin from 'firebase-admin';

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  try {
    const sig = req.headers['x-nowpayments-sig'];
    const payload = req.body;

    const sortedKeys = Object.keys(payload).sort();
    const sortedPayload = {};
    sortedKeys.forEach(key => {
      sortedPayload[key] = payload[key];
    });

    const hmac = crypto
      .createHmac('sha512', process.env.NOWPAYMENTS_IPN_SECRET)
      .update(JSON.stringify(sortedPayload))
      .digest('hex');

    if (hmac !== sig) {
      return res.status(400).send('Invalid signature');
    }

    if (payload.payment_status === 'finished' || payload.payment_status === 'confirmed') {
      const orderId = payload.order_id;

      await db.collection('orders').doc(orderId).set({
        status: 'paid',
        paymentStatus: payload.payment_status,
        actuallyPaid: payload.actually_paid || null,
        payCurrency: payload.pay_currency || null,
        paidAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }

    return res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook Error:', error);
    return res.status(500).json({ error: error.message });
  }
}
