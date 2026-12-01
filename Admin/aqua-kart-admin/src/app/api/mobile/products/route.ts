import { NextResponse } from "next/server";
import { DEALER_ROLE } from "@/lib/dealer-store";
import { getActiveProducts } from "@/lib/mobile-catalog";
import { requireShopper } from "@/lib/shopper-auth";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Active products. Approved dealers also receive wholesale prices.
export async function GET(request: Request) {
  try {
    const shopper = await requireShopper(request);

    if ("error" in shopper) {
      return errorResponse(shopper.error, shopper.status);
    }

    return NextResponse.json(
      await getActiveProducts(shopper.role === DEALER_ROLE),
    );
  } catch (error) {
    console.error("Could not fetch products:", error);
    return errorResponse("Failed to load products.", 500);
  }
}
