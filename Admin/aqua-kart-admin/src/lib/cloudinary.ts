import "server-only"; // the API secret must never reach the browser
import { v2 as cloudinary } from "cloudinary";

// Values come from .env.local. They have no NEXT_PUBLIC_ prefix, so they stay on the server.
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true, // always return https links
});

const UPLOAD_FOLDER = "aqua-kart";

// Uploads the file contents and returns the image's https link
export function uploadToCloudinary(fileContents: Buffer) {
  // The SDK uses a callback, so we wrap it in a Promise to use "await"
  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: UPLOAD_FOLDER, resource_type: "image" },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Cloudinary returned no result."));
          return;
        }

        resolve(result.secure_url);
      },
    );

    stream.end(fileContents);
  });
}
