export default async function handler(req, res) {
  // --- CORS: allow only your GHL domains ---
  const origin = req.headers.origin || "";
  const allowed = ["https://lp.staragile.com", "https://staragile.gohighlevel.com"];
  res.setHeader("Access-Control-Allow-Origin", allowed.includes(origin) ? origin : "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  try {
    const { amountPaise = 199900, currency = "INR", name = "", email = "", contact = "" } = req.body || {};

    // Build Razorpay Orders payload (form-encoded)
    const payload = new URLSearchParams({
      amount: String(amountPaise),                   // paise
      currency: currency.toUpperCase(),
      receipt: `rcpt_${Date.now()}`,
      payment_capture: "1",                          // <<< AUTO-CAPTURE
      "notes[name]": name,
      "notes[email]": email,
      "notes[contact]": (contact || "").replace(/\D+/g, "")
    });

    const auth = "Basic " + Buffer.from(`${process.env.RZP_KEY_ID}:${process.env.RZP_KEY_SECRET}`).toString("base64");

    const r = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
      body: payload.toString(),
    });

    const json = await r.json();
    if (!r.ok || !json.id) {
      return res.status(500).json({ error: "order_create_failed", detail: json });
    }
    // Return { order_id: ... } for convenience
    return res.status(200).json({ order_id: json.id });
  } catch (e) {
    return res.status(500).json({ error: "unexpected_error", detail: String(e) });
  }
}
