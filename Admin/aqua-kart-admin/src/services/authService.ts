// Browser-side login and logout
import { FirebaseError } from "firebase/app";
import {
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

export async function loginAdmin(email: string, password: string) {
  // The HTTP-only cookie holds the session, so Firebase should not save it in the browser
  await setPersistence(auth, inMemoryPersistence);

  const result = await signInWithEmailAndPassword(auth, email, password);

  try {
    const idToken = await result.user.getIdToken();

    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(data?.error ?? "Could not sign in. Please try again.");
    }
  } finally {
    await signOut(auth);
  }
}

export async function logoutAdmin() {
  const response = await fetch("/api/auth/session", { method: "DELETE" });

  if (!response.ok) {
    throw new Error("Could not sign out. Please try again.");
  }
}

// Turns an error into a message we can show on the screen
export function getLoginErrorMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    if (error.code === "auth/invalid-credential") {
      return "Incorrect email or password.";
    }
    if (error.code === "auth/user-disabled") {
      return "This account has been disabled.";
    }
    if (error.code === "auth/too-many-requests") {
      return "Too many attempts. Please wait and try again.";
    }
    if (error.code === "auth/network-request-failed") {
      return "Network error. Check your internet connection.";
    }
    return "Could not sign in. Please try again.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Could not sign in. Please try again.";
}
