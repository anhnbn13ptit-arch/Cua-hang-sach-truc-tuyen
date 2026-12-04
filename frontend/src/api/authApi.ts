import { api } from "./axios";
import type { AuthResponse, MeResponse } from "../types/auth";

export const registerRequest = async (payload: {
  name: string;
  email: string;
  password: string;
}) => {
  const { data } = await api.post<AuthResponse>("/auth/register", payload);
  return data.data;
};

export const loginRequest = async (payload: {
  email: string;
  password: string;
}) => {
  const { data } = await api.post<AuthResponse>("/auth/login", payload);
  return data.data;
};

export const getMeRequest = async () => {
  const { data } = await api.get<MeResponse>("/auth/me");
  return data.data;
};

export const updateProfileRequest = async (payload: { name: string }) => {
  const { data } = await api.patch<MeResponse>("/auth/me", payload);
  return data.data;
};

export const changePasswordRequest = async (payload: {
  currentPassword: string;
  newPassword: string;
}) => {
  await api.patch("/auth/password", payload);
};

export const deleteAccountRequest = async (password: string) => {
  await api.delete("/auth/me", { data: { password } });
};