import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import { handleIncomingMessage } from "./bot.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const production = process.env.NODE_ENV === "production";

app.get("/", (_req, res) => {
  res.type("text").send("AMIR BOT WHATSAPP server is running.");
});

app.get("/health", (_req, res) => {
  const configured = Boolean(
    process.env.WHATSAPP_TOKEN &&
    process.env.PHONE_NUMBER_ID &&
    process.env.VERIFY_TOKEN &&
    (!production || process.env.APP_SECRET)
  );
  res.status(configured ? 200 : 503).json({
    ok: true,
    service: "AMIR BOT WHATSAPP",
    configured,
    missing: [
      !process.env.WHATSAPP_TOKEN && "WHATSAPP_TOKEN",
      !process.env.PHONE_NUMBER_ID && "PHONE_NUMBER_ID",
      !process.env.VERIFY_TOKEN && "VERIFY_TOKEN",
      production && !process.env.APP_SECRET && "APP_SECRET"
    ].filter(Boolean)
  });
});

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe" && process.env.VERIFY_TOKEN && token === process.env.VERIFY_TOKEN) {
    return res.status(200).type("text").send(String(challenge || ""));
  }
  return res.sendStatus(403);
});

app.post("/webhook", express.raw({ type: "application/json", limit: "2mb" }), async (req, res) => {
  if (!Buffer.isBuffer(req.body)) return res.sendStatus(400);

  const appSecret = process.env.APP_SECRET;
  if (production && !appSecret) return res.sendStatus(503);
  if (appSecret) {
    const signature = req.get("x-hub-signature-256") || "";
    const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(req.body).digest("hex");
    const actualBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (actualBuffer.length !== expectedBuffer.length ||
        !crypto.timingSafeEqual(actualBuffer, expectedBuffer)) {
      return res.sendStatus(401);
    }
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.sendStatus(400);
  }

  // Acknowledge Meta quickly; process messages after the response.
  res.sendStatus(200);
  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field !== "messages") continue;
      const value = change.value || {};
      for (const message of value.messages || []) {
        try {
          const contact = (value.contacts || []).find(item => item.wa_id === message.from);
          await handleIncomingMessage(message, contact);
        } catch (error) {
          console.error("Failed to process WhatsApp message:", error);
        }
      }
    }
  }
});

app.listen(port, () => console.log("AMIR BOT listening on", port));
