export interface AdminProfile {
  name: string;
  email: string;
  imageUrl: string;
  role: "Administrator";
  accountStatus: "Active" | "Blocked";
}
