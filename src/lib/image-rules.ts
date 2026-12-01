// Upload rules, used by both the browser and the server
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

export const IMAGE_TYPE_MESSAGE = "Only JPEG, PNG and WebP images are allowed.";
export const IMAGE_SIZE_MESSAGE = "The image must be 5 MB or smaller.";
