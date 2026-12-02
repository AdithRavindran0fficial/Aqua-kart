import { NextResponse } from "next/server";
import { requireCartOwner } from "@/lib/cart-auth";
import { removeCartItems, setCartQuantity } from "@/lib/cart-store";

// The [productId] folder name becomes params.productId
interface RouteContext {
  params: Promise<{ productId: string }>;
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// Changes the quantity of an item that is already in the cart. Body: { quantity }
export async function PATCH(request: Request, { params }: RouteContext) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) {
    return errorResponse(owner.error, owner.status);
  }

  const { productId } = await params;
  const body = await request.json().catch(() => null);

  try {
    const result = await setCartQuantity(
      owner.uid,
      owner.role,
      productId,
      body?.quantity,
      true,
    );

    return result.ok
      ? NextResponse.json({ success: true })
      : errorResponse(result.error, result.status);
  } catch (error) {
    console.error("Could not update cart item:", error);
    return errorResponse("Failed to update the cart.", 500);
  }
}

// Removes one item. Removing an item that is not there is not an error.
export async function DELETE(request: Request, { params }: RouteContext) {
  const owner = await requireCartOwner(request);

  if ("error" in owner) {
    return errorResponse(owner.error, owner.status);
  }

  const { productId } = await params;

  try {
    await removeCartItems(owner.uid, [productId]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not remove cart item:", error);
    return errorResponse("Failed to update the cart.", 500);
  }
}
