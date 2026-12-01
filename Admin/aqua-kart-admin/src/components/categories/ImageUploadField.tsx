"use client";

import { useState, type ChangeEvent } from "react";
import FormField from "@/components/products/FormField";
import { inputClass } from "@/components/products/styles";
import { ALLOWED_IMAGE_TYPES } from "@/lib/image-rules";
import { uploadImage } from "@/services/uploadService";

interface ImageUploadFieldProps {
  label?: string;
  // The image link that will be saved
  imageUrl: string;
  // Validation message for the link
  error?: string;
  isUploading: boolean;
  onImageUrlChange: (url: string) => void;
  onUploadingChange: (isUploading: boolean) => void;
}

// Choose an image from the device, or paste a link, and see a preview
export default function ImageUploadField({
  label = "Category image (optional)",
  imageUrl,
  error,
  isUploading,
  onImageUrlChange,
  onUploadingChange,
}: ImageUploadFieldProps) {
  const [uploadError, setUploadError] = useState("");
  // Temporary link to the chosen file, shown while it uploads
  const [localPreview, setLocalPreview] = useState("");
  // Remembers a link that could not be displayed
  const [brokenUrl, setBrokenUrl] = useState("");

  const previewUrl = localPreview || imageUrl.trim();

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Clear the input, so choosing the same file again also works
    input.value = "";

    if (!file) {
      return;
    }

    const temporaryUrl = URL.createObjectURL(file);
    setUploadError("");
    setLocalPreview(temporaryUrl);
    onUploadingChange(true);

    try {
      onImageUrlChange(await uploadImage(file));
    } catch (error) {
      // The previous image link stays as it was
      setUploadError(
        error instanceof Error ? error.message : "Failed to upload the image.",
      );
    } finally {
      setLocalPreview("");
      URL.revokeObjectURL(temporaryUrl); // free the memory
      onUploadingChange(false);
    }
  }

  function handleRemove() {
    setUploadError("");
    onImageUrlChange("");
  }

  return (
    <div className="space-y-3">
      <div>
        <FormField label={label}>
          <input
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(",")}
            disabled={isUploading}
            onChange={handleFileChange}
            className="block w-full cursor-pointer text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-2 file:font-semibold file:text-sky-800 hover:file:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </FormField>
        <p className="mt-1 text-xs text-slate-500">
          JPEG, PNG or WebP, up to 5 MB.
        </p>
        {uploadError && (
          <p role="alert" className="mt-1 text-xs text-red-700">
            {uploadError}
          </p>
        )}
      </div>

      {previewUrl && (
        <div className="flex items-center gap-4">
          {previewUrl === brokenUrl ? (
            <div className="flex size-24 items-center justify-center rounded-lg bg-slate-100 text-center text-xs text-slate-500">
              No preview
            </div>
          ) : (
            // A plain <img> works with any image address
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Image preview"
              onError={() => setBrokenUrl(previewUrl)}
              className="size-24 rounded-lg border border-slate-200 object-cover"
            />
          )}

          {isUploading ? (
            <p role="status" className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-700"
              />
              Uploading...
            </p>
          ) : (
            <button
              type="button"
              onClick={handleRemove}
              className="cursor-pointer text-sm font-semibold text-red-700 underline"
            >
              Remove image
            </button>
          )}
        </div>
      )}

      <FormField label="Or paste an image URL" error={error}>
        <input
          type="url"
          placeholder="https://example.com/image.jpg"
          value={imageUrl}
          disabled={isUploading}
          onChange={(event) => onImageUrlChange(event.target.value)}
          className={inputClass}
        />
      </FormField>
    </div>
  );
}
