import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaymentsEmployerSelect } from "./PaymentsEmployerSelect";

const employers = [
  { id: 2, name: "Example Employer" },
  { id: 3, name: "Second Employer" },
];

afterEach(cleanup);

describe("PaymentsEmployerSelect confirmation", () => {
  it("stages a selection and only confirms it with OK", () => {
    const onChange = vi.fn();
    const onDraftChange = vi.fn();
    const onConfirm = vi.fn();
    render(
      <PaymentsEmployerSelect
        employers={employers}
        value=""
        onChange={onChange}
        onDraftChange={onDraftChange}
        onConfirm={onConfirm}
        confirmationLabel="OK"
      />,
    );

    const ok = screen.getByRole("button", { name: "OK" });
    expect(ok).not.toBeDisabled();

    fireEvent.click(screen.getByRole("combobox", { name: "Employer" }));
    fireEvent.click(screen.getByRole("option", { name: "Second Employer" }));

    // Choosing staged the employer without navigating.
    expect(onChange).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onDraftChange).toHaveBeenCalledWith("3");
    expect(screen.getByRole("combobox", { name: "Employer" })).toHaveTextContent("Second Employer");

    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith("3");
  });

  it("shows the hint instead of confirming an empty selection", () => {
    const onConfirm = vi.fn();
    render(
      <PaymentsEmployerSelect
        employers={employers}
        value=""
        onChange={() => undefined}
        onConfirm={onConfirm}
        confirmationLabel="OK"
        errorMessage="Select an employer first."
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Select an employer first.");
  });

  it("keeps the immediate onChange behaviour when no OK label is given", () => {
    const onChange = vi.fn();
    render(<PaymentsEmployerSelect employers={employers} value="" onChange={onChange} />);

    expect(screen.queryByRole("button", { name: "OK" })).toBeNull();
    fireEvent.click(screen.getByRole("combobox", { name: "Employer" }));
    fireEvent.click(screen.getByRole("option", { name: "Example Employer" }));
    expect(onChange).toHaveBeenCalledWith("2");
  });
});
