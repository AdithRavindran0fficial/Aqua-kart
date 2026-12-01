"use client";

import { useState, type SubmitEvent } from "react";
import Modal from "@/components/Modal";
import FormField from "@/components/products/FormField";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import type { AdminProfile } from "@/types/profile";

interface FormErrors {
  name?: string;
  imageUrl?: string;
}

interface EditProfileModalProps {
  profile: AdminProfile;
  onSave: (profile: AdminProfile) => void;
  onClose: () => void;
}

export default function EditProfileModal({
  profile,
  onSave,
  onClose,
}: EditProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [imageUrl, setImageUrl] = useState(profile.imageUrl);
  const [errors, setErrors] = useState<FormErrors>({});

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const newName = name.trim();
    const url = imageUrl.trim();
    const newErrors: FormErrors = {};

    if (newName === "") {
      newErrors.name = "Name is required.";
    } else if (newName.length < 2) {
      newErrors.name = "Name must be at least 2 characters.";
    }
    if (url !== "" && !/^https?:\/\/\S+$/i.test(url)) {
      newErrors.imageUrl = "Enter a link that starts with http:// or https://";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    // Only the name and image can change here
    onSave({ ...profile, name: newName, imageUrl: url });
  }

  return (
    <Modal title="Edit Profile" onClose={onClose}>
      {/* noValidate: we show our own error messages */}
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Name" error={errors.name}>
          <input
            type="text"
            maxLength={50}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Profile image URL (optional)" error={errors.imageUrl}>
          <input
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            className={inputClass}
          />
        </FormField>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
          <button type="submit" className={primaryButtonClass}>
            Save changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
