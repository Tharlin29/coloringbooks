export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { price_amount, order_id, order_description } = req.body;

    const response = await fetch('https://api.nowpayments.io/v1/invoice', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.NOWPAYMENTS_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        price_amount: price_amount,
        price_currency: 'usd',
        order_id: order_id,
        order_description: order_description,
        ipn_callback_url: 'https://coloringbooks-ten.vercel.app/api/webhook',
        success_url: 'https://coloringbooks-ten.vercel.app/?payment=success',
        cancel_url: 'https://coloringbooks-ten.vercel.app/?payment=cancel'
      })
    });

    const data = await response.json();
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
