// Browser-side function that sends an image to our upload API
import {
  IMAGE_SIZE_MESSAGE,
  ALLOWED_IMAGE_TYPES,
  IMAGE_TYPE_MESSAGE,
  MAX_IMAGE_SIZE,
} from "@/lib/image-rules";
import { checkResponse } from "@/services/categoryService";

// Returns the https link of the uploaded image
export async function uploadImage(file: File): Promise<string> {
  // Checked here too, so a wrong file is not sent at all
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error(IMAGE_TYPE_MESSAGE);
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error(IMAGE_SIZE_MESSAGE);
  }

  const formData = new FormData();
  formData.append("file", file);

  // No Content-Type header: the browser sets the multipart one itself
  const response = await fetch("/api/uploads", {
    method: "POST",
    body: formData,
  });
  // Redirects to the login page if the session has expired
  await checkResponse(response, "Failed to upload the image.");

  const data = await response.json();
  return data.secure_url;
}
