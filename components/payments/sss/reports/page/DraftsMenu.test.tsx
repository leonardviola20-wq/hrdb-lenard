import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SssReportDraft } from "@/components/payments/sss/reports/shared/types";
import { DraftsMenu } from "@/components/payments/sss/reports/page/DraftsMenu";

afterEach(cleanup);

const draft = (overrides: Partial<SssReportDraft> = {}): SssReportDraft => ({
  id: 7,
  kind: "CONTRIBUTION",
  employerId: 2,
  prn: "PRN-7",
  applicableMonth: 12,
  applicableYear: 2026,
  amountDue: "1500.00",
  entries: [],
  updatedAt: "2026-12-01T08:00:00.000Z",
  ...overrides,
});

function renderMenu(overrides: Partial<Parameters<typeof DraftsMenu>[0]> = {}) {
  const props = {
    visibleReportDrafts: [draft()],
    draftMenuOpen: false,
    setDraftMenuOpen: vi.fn(),
    kind: "CONTRIBUTION" as const,
    employers: [],
    saving: false,
    resumeReportDraft: vi.fn(),
    deleteReportDraft: vi.fn(),
    renderMeta: (item: SssReportDraft) => `${item.applicableMonth}/${item.applicableYear}`,
    ...overrides,
  };
  return { props, ...render(<DraftsMenu {...props} />) };
}

describe("DraftsMenu", () => {
  it("shows the draft count on the button", () => {
    renderMenu({ visibleReportDrafts: [draft(), draft({ id: 8 })] });
    expect(screen.getByRole("button", { name: /Drafts/ })).toHaveTextContent("2");
  });

  it("renders nothing but the toggle when closed", () => {
    renderMenu();
    expect(screen.queryByText(/Select a contribution draft/)).not.toBeInTheDocument();
  });

  it("resumes the chosen draft when open", async () => {
    const onResume = vi.fn();
    const setOpen = vi.fn();
    renderMenu({ draftMenuOpen: true, setDraftMenuOpen: setOpen, resumeReportDraft: onResume });

    fireEvent.click(screen.getByRole("button", { name: /12\/2026/ }));
    await waitFor(() => expect(onResume).toHaveBeenCalledWith(expect.objectContaining({ id: 7 })));
  });

  it("deletes the chosen draft when open", async () => {
    const onDelete = vi.fn();
    renderMenu({ draftMenuOpen: true, deleteReportDraft: onDelete });

    fireEvent.click(screen.getByRole("button", { name: "Delete draft" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 7 })));
  });

  it("toggles on click and shows an empty state", () => {
    const setOpen = vi.fn();
    renderMenu({ draftMenuOpen: true, visibleReportDrafts: [], setDraftMenuOpen: setOpen });

    expect(screen.getByText("No saved drafts for this report type.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Drafts/ }));
    expect(setOpen).toHaveBeenCalledWith(false);
  });
});
