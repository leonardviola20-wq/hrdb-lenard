import { cleanup, render } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveGrabSalePrintAddress } from "@/lib/grab-sales";
import { GrabSalesPrintReport } from "../GrabSalesPrintReport";
import { useGrabSalesPrint } from "./useGrabSalesPrint";

afterEach(cleanup);

type Employer = { id: number; name: string; longAddress?: string | null; shortAddress?: string | null };

const employers: Employer[] = [
  { id: 1, name: "Acme Corp", longAddress: "1 Acme Rd", shortAddress: "Acme" },
];

const baseRequest = {
  scope: "monthly" as const,
  period: { start: "2026-03-01", end: "2026-03-31" },
  branch: "Shangri-la",
  employerId: "1",
};

function makeResponse(entries: unknown[]) {
  return { ok: true, json: async () => ({ entries }) } as Response;
}

async function clickPrint(request = baseRequest, list = employers) {
  const onPrint = vi.fn();
  function Clickable() {
    const { printData, handlePrint } = useGrabSalesPrint(list, {
      resolveGrabSalePrintAddress,
      fetchEntriesUrl: (params) => `/test?${params}`,
      print: onPrint,
    });
    return (
      <div>
        <button type="button" onClick={() => void handlePrint(request)}>go</button>
        {printData && <GrabSalesPrintReport data={printData} />}
      </div>
    );
  }
  const utils = render(<Clickable />);
  await act(async () => {
    utils.getByText("go").click();
    await Promise.resolve();
    await Promise.resolve();
  });
  return { utils, onPrint };
}

describe("useGrabSalesPrint", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => makeResponse([]) as Response));
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0));
  });

  it("builds the print payload from the selected employer and branch address resolution", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain("start=2026-03-01");
      expect(String(input)).toContain("end=2026-03-31");
      return makeResponse([]) as Response;
    });
    vi.stubGlobal("fetch", fetchMock);
    const { utils } = await clickPrint();
    expect(utils.container.querySelector("#grab-sales-print-overlay")).toBeTruthy();
    expect(utils.container.textContent).toContain("Shangri-la");
    expect(utils.container.textContent).toContain("1 Acme Rd");
    expect(utils.container.textContent).toContain("03/01/26");
    expect(utils.container.textContent).toContain("03/31/26");
  });

  it("falls back to the employer's own address when branch matching fails", async () => {
    const { utils } = await clickPrint({
      ...baseRequest,
      branch: "Unknown Branch",
    });
    expect(utils.container.textContent).toContain("1 Acme Rd");
  });

  it("does not call window.print before the overlay is committed and painted", async () => {
    const onPrint = vi.fn();
    function Clickable() {
      const { printData, handlePrint } = useGrabSalesPrint(employers, {
        resolveGrabSalePrintAddress,
        fetchEntriesUrl: (params) => `/test?${params}`,
        print: onPrint,
      });
      return (
        <div>
          <button type="button" onClick={() => void handlePrint(baseRequest)}>go</button>
          {printData && <GrabSalesPrintReport data={printData} />}
        </div>
      );
    }
    const utils = render(<Clickable />);
    let rafCount = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCount += 1;
      return setTimeout(() => cb(0), 0);
    });
    await act(async () => {
      utils.getByText("go").click();
      await Promise.resolve();
      await Promise.resolve();
    });
    // The overlay commit is deferred until the act flush; allow the retry loop
    // to find it after act exits, then assert the print dialog fired.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    expect(rafCount).toBeGreaterThanOrEqual(2);
    expect(utils.container.querySelector("#grab-sales-print-overlay")).toBeTruthy();
    expect(onPrint).toHaveBeenCalled();
  });

  it("does not open the print dialog when the overlay is missing from the DOM", async () => {
    const onPrint = vi.fn();
    function Clickable() {
      const { handlePrint } = useGrabSalesPrint(employers, {
        resolveGrabSalePrintAddress,
        fetchEntriesUrl: (params) => `/test?${params}`,
        print: onPrint,
      });
      return <button type="button" onClick={() => void handlePrint(baseRequest)}>go</button>;
    }
    const utils = render(<Clickable />);
    await act(async () => {
      utils.getByText("go").click();
      await Promise.resolve();
      await Promise.resolve();
      await new Promise((resolve) => setTimeout(resolve, 600));
    });
    // No overlay was rendered (we didn't mount printData), so print must not fire.
    expect(onPrint).not.toHaveBeenCalled();
  });

  it("clears the print data on afterprint", async () => {
    const { utils } = await clickPrint();
    expect(utils.container.querySelector("#grab-sales-print-overlay")).toBeTruthy();
    await act(async () => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(utils.container.querySelector("#grab-sales-print-overlay")).toBeNull();
  });
});
