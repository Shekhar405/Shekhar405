import express from "express";
import 'dotenv/config'; // This loads the .env file immediately
import { createServer } from "http";
import { WebSocketServer } from "ws";
import axios from "axios";
import KiteConnect from "kiteconnect";
import crypto from "crypto";
import cors from "cors";
import "dotenv/config";

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.json());
app.use(cors());

// --- State Management ---
let accessToken = null;
const connections = {}; // Store WS connections by UserID

// Initialize KiteConnect
const kc = new KiteConnect.KiteConnect({
  api_key: process.env.ZERODHA_API_KEY || "",
});


// ✅ Checksum Generator (From your working code)
function generateChecksum(request_token) {
  const data = (process.env.ZERODHA_API_KEY || "") + request_token + (process.env.ZERODHA_API_SECRET || "");
  return crypto.createHash("sha256").update(data).digest("hex");
}

// --- API Endpoints ---

// 1. Get Login URL
app.get("/api/zerodha-login-url", (req, res) => {
  const apiKey = process.env.ZERODHA_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "API key missing in .env" });
  
  // Note: Using kite.trade for professional apps
  const loginUrl = `https://kite.trade/connect/login?api_key=${apiKey}&v=3`;
  res.json({ loginUrl });
});

// 2. Callback (Updated to redirect back to frontend)
app.get("/zerodha/callback", async (req, res) => {
  const { request_token } = req.query;

  try {
    const checksum = generateChecksum(request_token);
    const response = await axios.post(
      "https://api.kite.trade/session/token",
      new URLSearchParams({
        api_key: process.env.ZERODHA_API_KEY,
        request_token,
        checksum,
      }),
      { headers: { "X-Kite-Version": "3", "Content-Type": "application/x-www-form-urlencoded" } }
    );

    accessToken = response.data.data.access_token;
    const userId = response.data.data.user_id;
    
    kc.setAccessToken(accessToken);
    
    // REDIRECT back to frontend so the UI knows we are logged in
    res.redirect(`http://localhost:3000?auth=success&userId=${userId}&token=${accessToken}`);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// 3. Place Order (Called by your frontend's Stop-Loss logic)
app.post("/api/place-order", async (req, res) => {
  if (!accessToken) return res.status(401).json({ error: "Not logged in" });
  
  const { symbol, transaction_type, quantity } = req.body;
  const orderId = `ORD-${Date.now()}`;

  // In a real app, you'd use: await kc.placeOrder("regular", { ... })
  console.log(`Executing ${transaction_type} for ${symbol}`);
  
  res.json({ status: "success", order_id: orderId });
});

// --- WebSocket Logic (Required for page.tsx) ---

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const userId = url.searchParams.get('userId');

  if (!userId) return ws.terminate();
  connections[userId] = ws;

  ws.on('message', (message) => {
    const parsed = JSON.parse(message);
    if (parsed.type === 'subscribe-market-data') {
      // Mock Live Ticker
      const ticker = setInterval(() => {
        if (ws.readyState === 1) {
          const updates = parsed.data.map(token => ({
            instrument_token: token,
            last_price: (Math.random() * 50) + 2400, // Mock price around 2400
            volume_traded: Math.floor(Math.random() * 1000)
          }));
          ws.send(JSON.stringify({ type: 'market-data', data: updates }));
        } else {
          clearInterval(ticker);
        }
      }, 1000);
    }
  });

  ws.on('close', () => delete connections[userId]);
});

server.listen(4000, () => console.log("🚀 Server running on http://localhost:4000"));
