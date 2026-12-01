import { NextResponse } from "next/server";
import { uploadToCloudinary } from "@/lib/cloudinary";
import {
  ALLOWED_IMAGE_TYPES,
  IMAGE_SIZE_MESSAGE,
  IMAGE_TYPE_MESSAGE,
  MAX_IMAGE_SIZE,
} from "@/lib/image-rules";
import { getAdminSession } from "@/lib/session";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

// The file type sent by the browser can be faked, so we also check the first
// bytes of the file. Each image format always starts the same way.
function detectImageType(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") {
    return "image/jpeg";
  }
  if (bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
    return "image/png";
  }
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return "";
}

// Upload one image. The form field must be called "file".
export async function POST(request: Request) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Unauthorized.", 401);
  }

  // "formData" is null if the request is not multipart/form-data
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return errorResponse("Please choose an image file.", 400);
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return errorResponse(IMAGE_TYPE_MESSAGE, 400);
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return errorResponse(IMAGE_SIZE_MESSAGE, 413);
  }

  try {
    const fileContents = Buffer.from(await file.arrayBuffer());

    if (!ALLOWED_IMAGE_TYPES.includes(detectImageType(fileContents))) {
      return errorResponse(IMAGE_TYPE_MESSAGE, 400);
    }

    const url = await uploadToCloudinary(fileContents);

    return NextResponse.json({ secure_url: url }, { status: 201 });
  } catch (error) {
    // Details go to the server log only
    console.error("Could not upload the image:", error);
    return errorResponse("Failed to upload the image.", 500);
  }
}
