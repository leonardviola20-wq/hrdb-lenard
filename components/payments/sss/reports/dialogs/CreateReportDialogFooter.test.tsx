import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CreateReportDialogFooter } from "./CreateReportDialogFooter";

function renderFooter(
  showReportGenerationButton?: boolean,
  draftSaveStatus?: "idle" | "saving" | "saved",
) {
  return render(
    <CreateReportDialogFooter
      kind="LOAN"
      editReport={null}
      preview={false}
      saving={false}
      isTally
      draftId={null}
      prnTrimmed
      onOpenContributionTable={vi.fn()}
      onClose={vi.fn()}
      onSaveDraft={vi.fn()}
      onBackToEdit={vi.fn()}
      onSaveReport={vi.fn()}
      onStartPreview={vi.fn()}
      showContributionTableLink={false}
      showReportGenerationButton={showReportGenerationButton}
      draftSaveStatus={draftSaveStatus}
    />,
  );
}

describe("CreateReportDialogFooter", () => {
  it("keeps Generate Report available by default", () => {
    renderFooter();

    expect(screen.getByRole("button", { name: "Generate Report" })).toBeInTheDocument();
  });

  it("can hide report generation while keeping draft saving", () => {
    renderFooter(false);

    expect(screen.queryByRole("button", { name: "Generate Report" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Draft" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete Draft" })).not.toBeInTheDocument();
  });

  it("shows Delete for a persisted draft", () => {
    render(
      <CreateReportDialogFooter
        kind="LOAN"
        editReport={null}
        preview={false}
        saving={false}
        isTally
        draftId={11}
        prnTrimmed
        onOpenContributionTable={vi.fn()}
        onClose={vi.fn()}
        onSaveDraft={vi.fn()}
        onBackToEdit={vi.fn()}
        onSaveReport={vi.fn()}
        onStartPreview={vi.fn()}
        showContributionTableLink={false}
        showReportGenerationButton={false}
        showDeleteDraftButton
        onDeleteDraft={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("offers a tally-gated Save action instead of a draft-save action for a new Loan report", () => {
    const onSaveReport = vi.fn();
    const footer = (isTally: boolean) => (
      <CreateReportDialogFooter
        kind="LOAN"
        editReport={null}
        preview={false}
        saving={false}
        isTally={isTally}
        draftId={11}
        prnTrimmed
        onOpenContributionTable={vi.fn()}
        onClose={vi.fn()}
        onSaveDraft={vi.fn()}
        onBackToEdit={vi.fn()}
        onSaveReport={onSaveReport}
        onStartPreview={vi.fn()}
        showContributionTableLink={false}
        showReportGenerationButton={false}
        showDraftSaveButton={false}
        directSaveLabel="Save"
        showDeleteDraftButton
        onDeleteDraft={vi.fn()}
      />
    );
    const { rerender } = render(footer(false));

    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Update Draft" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Draft/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();

    rerender(footer(true));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSaveReport).toHaveBeenCalledOnce();
  });

  it("routes Update to report finalization rather than saving a draft", () => {
    const onSaveReport = vi.fn();
    const onSaveDraft = vi.fn();
    render(
      <CreateReportDialogFooter
        kind="LOAN"
        editReport={null}
        preview={false}
        saving={false}
        isTally
        draftId={11}
        prnTrimmed
        onOpenContributionTable={vi.fn()}
        onClose={vi.fn()}
        onSaveDraft={onSaveDraft}
        onBackToEdit={vi.fn()}
        onSaveReport={onSaveReport}
        onStartPreview={vi.fn()}
        showContributionTableLink={false}
        showReportGenerationButton={false}
        showDraftSaveButton={false}
        directSaveLabel="Update"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Update" }));

    expect(onSaveReport).toHaveBeenCalledOnce();
    expect(onSaveDraft).not.toHaveBeenCalled();
  });

  it("supports direct Contribution finalization without draft or report-generation actions", () => {
    const onSaveReport = vi.fn();
    const onSaveDraft = vi.fn();
    const footer = (isTally: boolean) => (
      <CreateReportDialogFooter
        kind="CONTRIBUTION"
        editReport={null}
        preview={false}
        saving={false}
        isTally={isTally}
        draftId={11}
        prnTrimmed
        onOpenContributionTable={vi.fn()}
        onClose={vi.fn()}
        onSaveDraft={onSaveDraft}
        onBackToEdit={vi.fn()}
        onSaveReport={onSaveReport}
        onStartPreview={vi.fn()}
        showContributionTableLink={false}
        showReportGenerationButton={false}
        showDraftSaveButton={false}
        directSaveLabel="Update"
        showDeleteDraftButton
        onDeleteDraft={vi.fn()}
      />
    );
    const { rerender } = render(footer(false));

    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Draft/ })).not.toBeInTheDocument();

    rerender(footer(true));
    fireEvent.click(screen.getByRole("button", { name: "Update" }));

    expect(onSaveReport).toHaveBeenCalledOnce();
    expect(onSaveDraft).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Generate Report" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("places the in-progress autosave status beside the footer actions", () => {
    renderFooter(false, "saving");

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Saving draft...");
    expect(status.parentElement).toContainElement(screen.getByRole("button", { name: "Save Draft" }));
  });

  it("does not render the completed autosave message inline in the footer", () => {
    renderFooter(false, "saved");

    expect(screen.queryByText("Draft saved automatically.")).not.toBeInTheDocument();
  });
});
