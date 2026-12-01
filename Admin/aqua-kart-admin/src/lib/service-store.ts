// Server-side helpers for service booking data
import "server-only";
import type { DocumentData } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { toIsoString } from "@/lib/order-store";
import { isValidId } from "@/lib/product-store";
import { BOOKING_STATUSES, SERVICE_TYPES } from "@/lib/service-rules";
import type {
  BookingStatusChange,
  ServiceBooking,
  Technician,
} from "@/types/service";

export const SERVICE_COLLECTION = "serviceBookings";
export const SERVICE_HISTORY_COLLECTION = "statusHistory";

function toText(value: unknown) {
  return typeof value === "string" ? value : "";
}

// Reads several documents of one collection at once
export async function getDocumentsById(collection: string, ids: unknown[]) {
  const validIds = [...new Set(ids)].filter(isValidId);
  const found = new Map<string, DocumentData>();

  if (validIds.length === 0) {
    return found;
  }

  const documents = await adminDb.getAll(
    ...validIds.map((id) => adminDb.collection(collection).doc(id)),
  );

  for (const document of documents) {
    const data = document.data();

    if (data) {
      found.set(document.id, data);
    }
  }

  return found;
}

// The address may be saved as text or as a map
function toAddressText(value: unknown) {
  if (typeof value !== "object" || value === null) {
    return toText(value);
  }

  const map = value as { [key: string]: unknown };
  const knownKeys = ["address", "city", "state", "postalCode"];
  // Known parts first, then any other parts
  const keys = [
    ...knownKeys,
    ...Object.keys(map).filter((key) => !knownKeys.includes(key)),
  ];

  return keys
    .map((key) => map[key])
    .filter((part) => typeof part === "string" || typeof part === "number")
    .filter((part) => part !== "")
    .join(", ");
}

// The technician may be saved as a name, or as a map with name and phone
function toTechnician(value: unknown): Technician | null {
  if (typeof value === "string") {
    return value ? { name: value, phone: "" } : null;
  }
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const map = value as { [key: string]: unknown };
  const name = toText(map.name);

  return name ? { name, phone: toText(map.phone) } : null;
}

// "customer" and "product" are the related documents, if they still exist
export function toBooking(
  id: string,
  data: DocumentData,
  customer: DocumentData | undefined,
  product: DocumentData | undefined,
): ServiceBooking {
  return {
    id,
    userId: toText(data.userId),
    customer: {
      // Details saved on the booking are used if the profile is missing
      name: toText(customer?.name) || toText(data.customerName),
      email: toText(customer?.email) || toText(data.customerEmail),
      phone: toText(customer?.phone) || toText(data.customerPhone),
      profileFound: customer !== undefined,
    },
    productId: toText(data.productId),
    productName: toText(product?.name) || toText(data.productName),
    productFound: product !== undefined,
    serviceType:
      SERVICE_TYPES.find((type) => type === data.serviceType) ?? "unknown",
    description: toText(data.description),
    address: toAddressText(data.address),
    latitude: typeof data.latitude === "number" ? data.latitude : null,
    longitude: typeof data.longitude === "number" ? data.longitude : null,
    preferredDate: toIsoString(data.preferredDate),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    status:
      BOOKING_STATUSES.find((status) => status === data.status) ?? "unknown",
    assignedTechnician: toTechnician(data.assignedTechnician),
    adminNotes: toText(data.adminNotes),
  };
}

export function toBookingStatusChange(
  id: string,
  data: DocumentData,
): BookingStatusChange {
  return {
    id,
    from: toText(data.from),
    to: toText(data.to),
    changedBy: toText(data.changedBy),
    changedAt: toIsoString(data.changedAt),
  };
}
