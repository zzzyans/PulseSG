// src/app/api/health-data/route.ts
import { NextResponse } from "next/server";
import { fetchHealthData } from "@/lib/health";

export async function GET() {
  try {
    return NextResponse.json(await fetchHealthData());
  } catch (error) {
    console.error("Failed to fetch combined data:", error);
    return NextResponse.json(
      { message: "Failed to fetch or process combined health data." },
      { status: 500 },
    );
  }
}
