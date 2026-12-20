/*
 * OpenJornada - Sistema de Registro de Jornada Laboral
 * Copyright (C) 2024 HappyAndroids (https://happyandroids.com)
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SettingsPage from "./page";

const api = vi.hoisted(() => ({
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
  testBackupConnection: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({ apiClient: api }));
vi.mock("@/components/AppWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/SubscriptionSettings", () => ({ default: () => null }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("react-hot-toast", () => ({ default: { error: vi.fn(), success: vi.fn() } }));

const config = {
  enabled: true,
  storage_type: "s3",
  retention_days: 30,
  s3_configured: true,
  s3_bucket: "shared",
  s3_endpoint: "https://s3.example.com",
};

beforeEach(() => {
  vi.clearAllMocks();
  api.getSettings.mockResolvedValue({ contact_email: "test@example.com", backup_config: config });
  api.testBackupConnection.mockResolvedValue({ success: true, message: "OK" });
  api.updateSettings.mockResolvedValue({ backup_config: { ...config, s3_prefix: "apps/jornada" } });
});

describe("S3 backup prefix", () => {
  it("defaults to backups and changes only the prefix with stored credentials", async () => {
    render(<SettingsPage />);
    const prefix = await screen.findByLabelText("s3Prefix");
    expect(prefix).toHaveValue("backups");
    fireEvent.change(prefix, { target: { value: "/apps/jornada/" } });
    fireEvent.click(screen.getByRole("button", { name: "saveBackup" }));

    await waitFor(() => expect(prefix).toHaveValue("apps/jornada"));
    expect(api.updateSettings.mock.calls[0][0].backup_config.s3_config).toEqual({
      prefix: "/apps/jornada/",
    });
  });

  it("loads the saved prefix and sends it when testing and saving credentials", async () => {
    api.getSettings.mockResolvedValue({
      contact_email: "test@example.com",
      backup_config: { ...config, s3_prefix: "apps/jornada" },
    });
    render(<SettingsPage />);
    expect(await screen.findByLabelText("s3Prefix")).toHaveValue("apps/jornada");
    const [key, secret] = screen.getAllByPlaceholderText("••••••••");
    fireEvent.change(key, { target: { value: "test-key" } });
    fireEvent.change(secret, { target: { value: "test-secret" } });
    fireEvent.click(screen.getByRole("button", { name: "testConnection" }));
    expect(api.testBackupConnection).toHaveBeenCalledWith(
      expect.objectContaining({ s3_bucket_name: "shared", s3_prefix: "apps/jornada" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "saveBackup" }));
    await waitFor(() => expect(api.updateSettings).toHaveBeenCalledOnce());
    expect(api.updateSettings.mock.calls[0][0].backup_config.s3_config).toMatchObject({
      bucket_name: "shared",
      access_key_id: "test-key",
      secret_access_key: "test-secret",
      prefix: "apps/jornada",
    });
  });
});
