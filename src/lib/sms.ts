// src/lib/sms.ts
import { createClient } from "redis";
import twilio from "twilio";

/**
 * Real SMS sending is off unless SMS_ENABLED=true. The public demo leaves it
 * off: an open endpoint that texts real phone numbers invites abuse and costs
 * money. Set SMS_ENABLED=true (plus Redis/Twilio env vars) to run it locally.
 */
export const SMS_ENABLED = process.env.SMS_ENABLED === "true";
export const SMS_DISABLED_MESSAGE = "SMS alerts are disabled in this public demo";

interface Subscriber {
  phoneNumber: string;
  location: string;
  region: string;
}

const SUBSCRIBERS_KEY = "subscribers";

// One connection per server instance, reused across requests (and across warm
// serverless invocations). Opening and closing per call raced when requests
// overlapped: one call could disconnect while another was mid-command.
type Redis = ReturnType<typeof createClient>;
let redisPromise: Promise<Redis> | null = null;

function getRedis(): Promise<Redis> {
  if (!redisPromise) {
    const client = createClient({ url: process.env.REDIS_URL });
    client.on("error", (err) => console.error("Redis Client Error", err));
    redisPromise = client
      .connect()
      .then(() => client)
      .catch((err) => {
        redisPromise = null; // allow a retry on the next call
        throw err;
      });
  }
  return redisPromise;
}

// Created lazily so importing this module never fails when Twilio isn't configured.
let twilioClient: ReturnType<typeof twilio> | null = null;
function getTwilio() {
  twilioClient ??= twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN,
  );
  return twilioClient;
}

async function getSubscribers(): Promise<Subscriber[]> {
  const data = await (await getRedis()).get(SUBSCRIBERS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function saveSubscriber(
  phoneNumber: string,
  location: string,
  region: string,
) {
  const subscribers = await getSubscribers();
  if (subscribers.some((sub) => sub.phoneNumber === phoneNumber)) return;

  await (await getRedis()).set(
    SUBSCRIBERS_KEY,
    JSON.stringify([...subscribers, { phoneNumber, location, region }]),
  );
  console.log(`Subscriber saved: ${phoneNumber}`);
}

/** Sends messageBody to every matching subscriber; returns how many were texted. */
async function sendToSubscribers(
  matches: (sub: Subscriber) => boolean,
  messageBody: string,
): Promise<number> {
  const targets = (await getSubscribers()).filter(matches);
  await Promise.all(
    targets.map((sub) =>
      getTwilio().messages.create({
        body: messageBody,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: sub.phoneNumber,
      }),
    ),
  );
  return targets.length;
}

/** Sends an SMS alert to all subscribers in a specific dengue cluster location. */
export function sendDengueAlert(location: string, messageBody: string) {
  return sendToSubscribers((sub) => sub.location === location, messageBody);
}

/** Sends an SMS alert to all subscribers in a broad PSI region (e.g., "north"). */
export function sendPsiAlert(region: string, messageBody: string) {
  return sendToSubscribers(
    (sub) => sub.region.toLowerCase() === region.toLowerCase(),
    messageBody,
  );
}
