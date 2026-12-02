import { NextResponse } from "next/server";
import { canSeeDealerPrices } from "@/lib/catalog-viewer";
import { getActiveProducts } from "@/lib/mobile-catalog";

// Public: anyone can browse the active products with retail prices.
// Wholesale prices are added only for approved dealers.
export async function GET(request: Request) {
  try {
    return NextResponse.json(
      await getActiveProducts(await canSeeDealerPrices(request)),
    );
  } catch (error) {
    console.error("Could not fetch products:", error);
    return NextResponse.json(
      { error: "Failed to load products." },
      { status: 500 },
    );
  }
}
