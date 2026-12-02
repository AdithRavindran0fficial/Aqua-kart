import { NextResponse } from "next/server";
import { requireCartOwner } from "@/lib/cart-auth";
import { clearCart, getCart } from "@/lib/cart-store";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// The signed-in customer's or approved dealer's own cart, priced for their role
export async function GET(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) {
    return errorResponse(owner.error, owner.status);
  }

  try {
    return NextResponse.json(await getCart(owner.uid, owner.role));
  } catch (error) {
    console.error("Could not fetch cart:", error);
    return errorResponse("Failed to load the cart.", 500);
  }
}

// Removes every item from the cart. Orders and order items are never touched.
export async function DELETE(request: Request) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) {
    return errorResponse(owner.error, owner.status);
  }

  try {
    await clearCart(owner.uid);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not clear cart:", error);
    return errorResponse("Failed to clear the cart.", 500);
  }
}
