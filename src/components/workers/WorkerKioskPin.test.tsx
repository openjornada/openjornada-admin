import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import WorkerKioskPin from "./WorkerKioskPin";

const mocks = vi.hoisted(() => ({
  generateWorkerPin: vi.fn(),
}));

vi.mock("@/lib/api-client", () => ({ apiClient: mocks }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));
vi.mock("react-hot-toast", () => ({
  default: { error: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.generateWorkerPin.mockResolvedValue({ pin: "482913" });
});

describe("WorkerKioskPin", () => {
  it("requests a PIN with the email option and displays it once in a modal", async () => {
    render(<WorkerKioskPin workerId="worker-1" hasPin />);
    fireEvent.click(screen.getByLabelText("pinSendEmail"));
    fireEvent.click(screen.getByRole("button", { name: "pinRegenerate" }));

    expect(await screen.findByText("482913")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveTextContent("pinOneTimeWarning");
    expect(mocks.generateWorkerPin).toHaveBeenCalledWith("worker-1", true);
  });

  it("closes and clears the one-time PIN modal", async () => {
    render(<WorkerKioskPin workerId="worker-2" />);
    fireEvent.click(screen.getByRole("button", { name: "pinGenerate" }));
    await screen.findByText("482913");
    fireEvent.click(screen.getByRole("button", { name: "close" }));
    expect(screen.queryByText("482913")).not.toBeInTheDocument();
  });
});
