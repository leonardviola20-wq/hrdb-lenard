import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DeliveryWorkspace } from "./DeliveryWorkspace";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("DeliveryWorkspace status changes", () => {
  const delivery = {
    id: 8,
    deliveryNumber: "AS-111926-01",
    destinationBranch: "Shangri-La",
    deliveryMethod: "IN_HOUSE_DRIVER_VAN",
    courierDetails: null,
    scheduledDate: "2026-11-19T00:00:00.000Z",
    status: "PENDING",
    notes: null,
    createdAt: "2026-11-19T00:00:00.000Z",
    items: [],
  };

  it("keeps the existing status and skips PATCH when confirmation is cancelled", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ products: [], deliveries: [delivery] }),
    });
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(false);
    vi.stubGlobal("fetch", fetchMock);
    render(<DeliveryWorkspace />);

    await screen.findByText(delivery.deliveryNumber);
    const statusSelect = screen.getByRole("combobox");
    fetchMock.mockClear();
    fireEvent.change(statusSelect, { target: { value: "IN_TRANSIT" } });

    expect(confirmMock).toHaveBeenCalledWith(
      "Change delivery AS-111926-01 status from Pending to In Transit?",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(statusSelect).toHaveValue("PENDING");
  });

  it("sends the status PATCH only after confirmation", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ products: [], deliveries: [delivery] }),
    });
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.stubGlobal("fetch", fetchMock);
    render(<DeliveryWorkspace />);

    await screen.findByText(delivery.deliveryNumber);
    const statusSelect = screen.getByRole("combobox");
    fetchMock.mockClear();
    fireEvent.change(statusSelect, { target: { value: "IN_TRANSIT" } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/purchasing/deliveries/8",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ status: "IN_TRANSIT" }),
      }),
    );
  });
});
