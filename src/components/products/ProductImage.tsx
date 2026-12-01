"use client";

import { useState } from "react";
import WaterDropIcon from "@/components/WaterDropIcon";

// Shows the product image, or a water drop if there is no working image
export default function ProductImage({
  url,
  name,
}: {
  url: string;
  name: string;
}) {
  const [failedUrl, setFailedUrl] = useState("");

  if (url === "" || url === failedUrl) {
    return (
      <div className="flex size-12 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
        <WaterDropIcon className="size-6" />
      </div>
    );
  }

  return (
    // A plain <img> works with any image address. next/image needs each domain configured.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      onError={() => setFailedUrl(url)}
      className="size-12 rounded-lg border border-slate-200 object-cover"
    />
  );
}
