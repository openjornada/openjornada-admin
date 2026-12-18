import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import KiosksPage from "./page";

const mocks = vi.hoisted(() => ({
  getKioskDevices: vi.fn(),
  getCompanies: vi.fn(),
  createKioskDevice: vi.fn(),
  regenerateKioskActivationCode: vi.fn(),
  revokeKioskDevice: vi.fn(),
  deleteKioskDevice: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({ apiClient: mocks }));
vi.mock("@/components/AppWrapper", () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("react-hot-toast", () => ({
  default: { error: vi.fn(), success: vi.fn() },
}));

const device = {
  id: "device-1",
  name: "Front desk",
  company_id: "company-1",
  company_name: "Example Ltd",
  status: "active" as const,
  created_by: "admin@example.com",
  created_at: "2026-01-01T10:00:00Z",
  last_seen_at: "2026-01-02T10:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getKioskDevices.mockResolvedValue([device]);
  mocks.getCompanies.mockResolvedValue([{ id: "company-1", name: "Example Ltd" }]);
  mocks.createKioskDevice.mockResolvedValue({ ...device, status: "pending_activation", activation_code: "ABCD2345" });
  mocks.regenerateKioskActivationCode.mockResolvedValue({ activation_code: "WXYZ2345" });
  mocks.revokeKioskDevice.mockResolvedValue(undefined);
  mocks.deleteKioskDevice.mockResolvedValue(undefined);
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

describe("KiosksPage", () => {
  it("creates a kiosk and shows its one-time activation code and webapp URL", async () => {
    render(<KiosksPage />);
    await screen.findByText("Front desk");

    fireEvent.click(screen.getByRole("button", { name: "new" }));
    fireEvent.change(screen.getByLabelText("name"), { target: { value: "Warehouse" } });
    fireEvent.change(screen.getByLabelText("company"), { target: { value: "company-1" } });
    fireEvent.click(screen.getByRole("button", { name: "create" }));

    expect(await screen.findByText("ABCD2345")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /\/trabajadores\/kiosk/ })).toHaveAttribute(
      "href",
      `${window.location.origin}/trabajadores/kiosk`
    );
    expect(mocks.createKioskDevice).toHaveBeenCalledWith({
      name: "Warehouse",
      company_id: "company-1",
    });
  });

  it("requires confirmation before revoking a device", async () => {
    render(<KiosksPage />);
    await screen.findByText("Front desk");

    fireEvent.click(screen.getByRole("button", { name: "revoke" }));

    expect(window.confirm).toHaveBeenCalledWith("confirmRevoke");
    await waitFor(() => expect(mocks.revokeKioskDevice).toHaveBeenCalledWith("device-1"));
  });

  it("requires confirmation before regenerating a code and displays the new code once", async () => {
    render(<KiosksPage />);
    await screen.findByText("Front desk");

    fireEvent.click(screen.getByRole("button", { name: "regenerateCode" }));

    expect(window.confirm).toHaveBeenCalledWith("confirmRegenerate");
    expect(await screen.findByText("WXYZ2345")).toBeInTheDocument();
    expect(mocks.regenerateKioskActivationCode).toHaveBeenCalledWith("device-1");
  });

  it("requires confirmation before deleting a device", async () => {
    render(<KiosksPage />);
    await screen.findByText("Front desk");

    fireEvent.click(screen.getByRole("button", { name: "delete" }));

    expect(window.confirm).toHaveBeenCalledWith("confirmDelete");
    await waitFor(() => expect(mocks.deleteKioskDevice).toHaveBeenCalledWith("device-1"));
  });
});
