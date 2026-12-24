// src/app/api/dengue-alert/route.ts
import { NextResponse } from "next/server";
import { SMS_DISABLED_MESSAGE, SMS_ENABLED, sendDengueAlert } from "@/lib/sms";

export async function POST(request: Request) {
  if (!SMS_ENABLED) {
    return NextResponse.json({ message: SMS_DISABLED_MESSAGE }, { status: 503 });
  }

  try {
    const { area, cases } = await request.json();
    if (!area || cases === undefined) {
      return NextResponse.json(
        { message: "Missing area or cases data." },
        { status: 400 },
      );
    }

    const messageBody = `SG Health Alert: A high-risk dengue cluster with ${cases} cases has been identified in your area (${area}). Please take immediate precautions.`;

    // Awaited: on serverless hosts the function can be frozen once the
    // response is sent, so fire-and-forget sends may never complete.
    const sent = await sendDengueAlert(area, messageBody);

    return NextResponse.json({
      message: `Dengue alert sent to ${sent} subscriber(s) in ${area}.`,
    });
  } catch (error) {
    console.error("Failed to dispatch dengue alert:", error);
    return NextResponse.json(
      { message: "Failed to dispatch dengue alert." },
      { status: 500 },
    );
  }
}
