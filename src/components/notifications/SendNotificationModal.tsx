"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import Modal from "@/components/Modal";
import FormField from "@/components/products/FormField";
import {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/products/styles";
import {
  BODY_LIMIT,
  isSingleRecipient,
  TARGET_TYPES,
  targetTypeLabels,
  TITLE_LIMIT,
} from "@/lib/notification-rules";
import { getCustomers } from "@/services/customerService";
import { getDealers } from "@/services/dealerService";
import { sendNotification } from "@/services/notificationService";
import type { SendResult, TargetType } from "@/types/notification";

interface Recipient {
  id: string;
  label: string;
}

interface FormErrors {
  recipient?: string;
  title?: string;
  body?: string;
}

// Lets the server recognise a repeated request and not send it twice
function createRequestId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

// Blocked users and unapproved dealers cannot be chosen
async function fetchRecipients() {
  const [customers, dealers] = await Promise.all([
    getCustomers(),
    getDealers(),
  ]);
  const toRecipient = (user: { id: string; name: string; email: string }) => ({
    id: user.id,
    label: `${user.name || "Unnamed"} (${user.email || user.id})`,
  });

  return {
    customers: customers.filter((user) => !user.isBlocked).map(toRecipient),
    dealers: dealers
      .filter((user) => !user.isBlocked && user.dealerStatus === "approved")
      .map(toRecipient),
  };
}

export default function SendNotificationModal({
  onSent,
  onClose,
}: {
  onSent: (result: SendResult) => void;
  onClose: () => void;
}) {
  const [targetType, setTargetType] = useState<TargetType>("customer");
  const [userId, setUserId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [requestId, setRequestId] = useState(createRequestId);

  const [recipients, setRecipients] = useState<{
    customers: Recipient[];
    dealers: Recipient[];
  } | null>(null);
  const [recipientError, setRecipientError] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  // True while asking the admin to confirm a message to a whole group
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const isSingle = isSingleRecipient(targetType);
  const isDealerTarget =
    targetType === "dealer" || targetType === "all_approved_dealers";
  const options =
    (isDealerTarget ? recipients?.dealers : recipients?.customers) ?? [];

  function loadRecipients() {
    fetchRecipients()
      .then((data) => {
        setRecipients(data);
        setRecipientError("");
      })
      .catch((error) => {
        setRecipientError(
          error instanceof Error ? error.message : "Could not load recipients.",
        );
      });
  }

  // Load the customer and dealer lists when the popup opens
  useEffect(() => {
    fetchRecipients()
      .then(setRecipients)
      .catch((error) => {
        setRecipientError(
          error instanceof Error ? error.message : "Could not load recipients.",
        );
      });
  }, []);

  // Any change makes this a new message, so it gets a new request ID
  function markChanged() {
    setRequestId(createRequestId());
    setIsConfirming(false);
    setSendError("");
  }

  function validate() {
    const newErrors: FormErrors = {};

    if (isSingle && userId === "") {
      newErrors.recipient = "Please choose a recipient.";
    }
    if (title.trim() === "") {
      newErrors.title = "Title is required.";
    }
    if (body.trim() === "") {
      newErrors.body = "Message is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSending || !validate()) {
      return;
    }
    // A message to a whole group needs a second click
    if (!isSingle && !isConfirming) {
      setIsConfirming(true);
      return;
    }

    setSendError("");
    setIsSending(true);

    try {
      const result = await sendNotification({
        targetType,
        userId: isSingle ? userId : undefined,
        title: title.trim(),
        body: body.trim(),
        requestId,
      });
      onSent(result);
    } catch (error) {
      // The request ID is kept, so trying again will not send duplicates
      setSendError(
        error instanceof Error
          ? error.message
          : "Failed to send the notification.",
      );
      setIsSending(false);
    }
  }

  // The popup cannot be closed while sending
  function handleClose() {
    if (!isSending) {
      onClose();
    }
  }

  const noEligible = recipients !== null && options.length === 0;

  return (
    <Modal title="Send Notification" onClose={handleClose}>
      {/* noValidate: we show our own error messages */}
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={isSending} className="space-y-4">
          <FormField label="Send to">
            <select
              value={targetType}
              onChange={(event) => {
                setTargetType(event.target.value as TargetType);
                setUserId("");
                markChanged();
              }}
              className={inputClass}
            >
              {TARGET_TYPES.map((type) => (
                <option key={type} value={type}>
                  {targetTypeLabels[type]}
                </option>
              ))}
            </select>
          </FormField>

          {isSingle && (
            <FormField label="Recipient" error={errors.recipient}>
              <select
                value={userId}
                onChange={(event) => {
                  setUserId(event.target.value);
                  markChanged();
                }}
                className={inputClass}
              >
                <option value="">
                  {recipients ? "Select a recipient" : "Loading recipients..."}
                </option>
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          {recipientError && (
            <p role="alert" className="text-sm text-red-700">
              {recipientError}{" "}
              <button
                type="button"
                onClick={loadRecipients}
                className="cursor-pointer font-semibold underline"
              >
                Try again
              </button>
            </p>
          )}

          {recipients && (
            <p className="text-xs text-slate-500">
              {options.length} eligible{" "}
              {isDealerTarget ? "approved dealer(s)" : "customer(s)"}. Blocked
              users are left out.
            </p>
          )}

          <FormField label="Title" error={errors.title}>
            <input
              type="text"
              maxLength={TITLE_LIMIT}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                markChanged();
              }}
              className={inputClass}
            />
          </FormField>

          <div>
            <FormField label="Message" error={errors.body}>
              <textarea
                rows={4}
                maxLength={BODY_LIMIT}
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  markChanged();
                }}
                className={inputClass}
              />
            </FormField>
            <p className="mt-1 text-right text-xs text-slate-500">
              {body.length}/{BODY_LIMIT}
            </p>
          </div>

          <p className="text-xs text-slate-500">
            Do not include passwords, payment details or other private
            information.
          </p>

          {isConfirming && (
            <p
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              This will send to {options.length} recipient(s). Click Confirm
              send to continue.
            </p>
          )}

          {sendError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {sendError}
            </p>
          )}

          {isSending && (
            <p role="status" className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-700"
              />
              Sending... Please keep this page open.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className={`${secondaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={noEligible}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isSending
                ? "Sending..."
                : isConfirming
                  ? "Confirm send"
                  : "Send"}
            </button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
