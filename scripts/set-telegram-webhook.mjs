// Points @postbrain_bot at the webhook route, with the secret Telegram sends back in
// X-Telegram-Bot-Api-Secret-Token. Run AFTER the route is deployed:
//   node --env-file=.env.local scripts/set-telegram-webhook.mjs [https://postbrain-app.vercel.app]
// Needs TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in the environment. Prints no secrets.

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const base = (process.argv[2] ?? "https://postbrain-app.vercel.app").replace(/\/+$/, "");

if (!token || !secret) {
  console.error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET first.");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  console.error("TELEGRAM_WEBHOOK_SECRET may only use A-Z, a-z, 0-9, _ and - (1-256 chars).");
  process.exit(1);
}
if (!base.startsWith("https://")) {
  console.error("Telegram only delivers webhooks over HTTPS.");
  process.exit(1);
}

async function api(method, params) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${method}: ${data.description}`);
  return data.result;
}

const url = `${base}/api/telegram/webhook`;
await api("setWebhook", {
  url,
  secret_token: secret,
  allowed_updates: ["message", "callback_query"],
  drop_pending_updates: true,
  max_connections: 20,
});
await api("setMyCommands", {
  commands: [
    { command: "start", description: "Connect or turn notifications on" },
    { command: "stop", description: "Turn notifications off" },
    { command: "help", description: "What this bot does" },
  ],
});
const info = await api("getWebhookInfo", {});
console.log(`Webhook set to ${info.url}`);
console.log(`Pending updates: ${info.pending_update_count}; allowed: ${(info.allowed_updates ?? []).join(", ")}`);
if (info.last_error_message) console.log(`Last error: ${info.last_error_message}`);
