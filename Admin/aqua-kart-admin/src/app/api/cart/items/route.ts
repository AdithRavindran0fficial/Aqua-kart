import { NextResponse } from "next/server";
import { requireCartOwner } from "@/lib/cart-auth";
import { setCartQuantity } from "@/lib/cart-store";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Adds a product to the cart, or sets its quantity if it is already there.
// Body: { productId, quantity }. The quantity replaces the old one, so repeating
// the request does not add twice.
export async function POST(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) {
    return errorResponse(owner.error, owner.status);
  }

  const body = await request.json().catch(() => null);

  if (typeof body?.productId !== "string") {
    return errorResponse("A valid product is required.", 400);
  }

  try {
    const result = await setCartQuantity(
      owner.uid,
      owner.role,
      body.productId,
      body.quantity,
      false,
    );

    return result.ok
      ? NextResponse.json({ success: true })
      : errorResponse(result.error, result.status);
  } catch (error) {
    console.error("Could not save cart item:", error);
    return errorResponse("Failed to update the cart.", 500);
  }
}
