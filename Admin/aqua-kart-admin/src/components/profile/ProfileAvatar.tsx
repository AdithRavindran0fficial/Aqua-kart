"use client";

import { useState } from "react";

// Shows the profile image, or the first letter of the name if there is no working image
export default function ProfileAvatar({
  url,
  name,
}: {
  url: string;
  name: string;
}) {
  const [failedUrl, setFailedUrl] = useState("");
  const sizeClass =
    "size-28 shrink-0 rounded-full border-4 border-white shadow-lg";

  if (url === "" || url === failedUrl) {
    return (
      <div
        aria-hidden="true"
        className={`${sizeClass} flex items-center justify-center bg-linear-to-br from-cyan-500 to-blue-700 text-4xl font-bold text-white`}
      >
        {name.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    // A plain <img> works with any image address. next/image needs each domain configured.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`Profile picture of ${name}`}
      onError={() => setFailedUrl(url)}
      className={`${sizeClass} bg-white object-cover`}
    />
  );
}
