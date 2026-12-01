// A customer as returned by the admin API
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  // ISO date text, or empty if the document has no date
  createdAt: string;
  isBlocked: boolean;
}
