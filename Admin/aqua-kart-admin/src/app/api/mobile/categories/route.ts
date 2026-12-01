import { NextResponse } from "next/server";
import { getActiveCategories } from "@/lib/mobile-catalog";
import { requireShopper } from "@/lib/shopper-auth";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Active categories, for customers and approved dealers
export async function GET(request: Request) {
  try {
    const shopper = await requireShopper(request);

    if ("error" in shopper) {
      return errorResponse(shopper.error, shopper.status);
    }

    return NextResponse.json(await getActiveCategories());
  } catch (error) {
    console.error("Could not fetch categories:", error);
    return errorResponse("Failed to load categories.", 500);
  }
}
