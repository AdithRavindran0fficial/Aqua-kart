import { NextResponse } from "next/server";
import { getActiveCategories } from "@/lib/mobile-catalog";

// Public: anyone can browse the active categories, signed in or not
export async function GET() {
  try {
    return NextResponse.json(await getActiveCategories());
  } catch (error) {
    console.error("Could not fetch categories:", error);
    return NextResponse.json(
      { error: "Failed to load categories." },
      { status: 500 },
    );
  }
}
