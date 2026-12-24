// src/app/api/subscribe/route.ts
import { NextResponse } from "next/server";
import { SMS_DISABLED_MESSAGE, SMS_ENABLED, saveSubscriber } from "@/lib/sms";

export async function POST(request: Request) {
  if (!SMS_ENABLED) {
    return NextResponse.json({ message: SMS_DISABLED_MESSAGE }, { status: 503 });
  }

  try {
    const { phoneNumber, location, region } = await request.json();
    if (!phoneNumber || !location || !region) {
      return NextResponse.json({ message: "Missing required fields." }, { status: 400 });
    }
    await saveSubscriber(phoneNumber, location, region);
    return NextResponse.json(
      { message: `Subscribed ${phoneNumber} for region: ${region}!` },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to save subscriber:", error);
    return NextResponse.json(
      { message: "Failed to save subscriber." },
      { status: 500 },
    );
  }
}
