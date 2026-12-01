"use client";

import { useState } from "react";
import Icon from "@/components/dashboard/Icon";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { primaryButtonClass } from "@/components/products/styles";
import EditProfileModal from "@/components/profile/EditProfileModal";
import ProfileAvatar from "@/components/profile/ProfileAvatar";
import { sampleProfile } from "@/lib/sample-profile";
import type { AdminProfile } from "@/types/profile";

// Shows the profile and opens the edit popup
export default function ProfileManager() {
  const [profile, setProfile] = useState<AdminProfile>(sampleProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  function openEditForm() {
    setSuccessMessage("");
    setIsEditing(true);
  }

  function handleSave(updatedProfile: AdminProfile) {
    setProfile(updatedProfile);
    setIsEditing(false);
    setSuccessMessage("Profile updated.");
  }

  const details = [
    { label: "Name", value: profile.name },
    { label: "Email address", value: profile.email },
    { label: "Role", value: profile.role },
  ];

  return (
    <>
      {/* This stays on the page so screen readers announce new messages */}
      <div role="status">
        {successMessage && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {successMessage}
          </p>
        )}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <ProfileAvatar url={profile.imageUrl} name={profile.name} />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold break-words">{profile.name}</h2>
            <p className="text-sm break-all text-slate-600">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={openEditForm}
            className={primaryButtonClass}
          >
            <Icon name="edit" className="size-4" />
            Edit Profile
          </button>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 text-sm sm:grid-cols-2">
          {details.map((detail) => (
            <div key={detail.label} className="rounded-lg bg-slate-50 p-4">
              <dt className="text-slate-600">{detail.label}</dt>
              <dd className="mt-1 font-semibold break-all">{detail.value}</dd>
            </div>
          ))}
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="text-slate-600">Account status</dt>
            <dd className="mt-1">
              <StatusBadge status={profile.accountStatus} />
            </dd>
          </div>
        </dl>
      </section>

      {isEditing && (
        <EditProfileModal
          profile={profile}
          onSave={handleSave}
          onClose={() => setIsEditing(false)}
        />
      )}
    </>
  );
}
