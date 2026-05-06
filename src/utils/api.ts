import * as SecureStore from "expo-secure-store";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;
// src/utils/api.ts
export async function apiRequest(method: string, url: string, data?: unknown) {
  // Always get the fresh token from storage
  const authKey = await SecureStore.getItemAsync("auth_role");
  let accessToken = null;

  if (authKey) {
    const parsed = JSON.parse(authKey);
    accessToken = parsed.access_token;
  }

  const res = await fetch(`${BASE_URL}${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!res.ok) {
    if (res.status === 401) throw new Error("Unauthorized");
    const body = await res.json().catch(() => null);
    const message = body?.detail ?? "API Error";
    const error = new Error(message) as Error & { status: number };
    error.status = res.status;
    throw error;
  }

  return await res.json();
}
