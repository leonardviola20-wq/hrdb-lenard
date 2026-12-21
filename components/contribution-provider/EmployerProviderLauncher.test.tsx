import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EmployerProviderLauncher from "./EmployerProviderLauncher";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(cleanup);

describe("EmployerProviderLauncher responsive provider actions", () => {
  it("opens New/View as a downward overlay inside the provider column", () => {
    render(
      <EmployerProviderLauncher
        providers={[
          { label: "SSS", href: "/payments/contributions", provider: "sss" },
          { label: "PagIBIG", href: "/payments/contributions", provider: "pagibig" },
          { label: "PhilHealth", href: "/payments/contributions", provider: "philhealth" },
        ]}
        employers={[{ id: 2, name: "Example Employer" }]}
        initialEmployerId="2"
        initialProvider="sss"
        vertical
        responsiveProviderLayout
        showProviderActions
      />,
    );

    const trigger = screen.getByRole("button", { name: "SSS report actions" });
    const providerCard = trigger.parentElement;
    expect(providerCard).not.toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);

    const actionGroup = screen.getByRole("group", { name: "SSS report actions" });
    expect(actionGroup).toBeVisible();
    expect(providerCard).toContainElement(actionGroup);
    expect(trigger.className).not.toContain("aspect-square");
    expect(actionGroup.className).toContain("absolute");
    expect(within(actionGroup).getByRole("link", { name: "New" })).toBeInTheDocument();
    expect(within(actionGroup).getByRole("link", { name: "View" })).toBeInTheDocument();
  });

  it("shows a bounded employer overlay and supports keyboard selection", async () => {
    const onEmployerChange = vi.fn();
    render(
      <EmployerProviderLauncher
        providers={[{ label: "SSS", href: "/payments/contributions", provider: "sss" }]}
        employers={[
          { id: 2, name: "Example Employer" },
          { id: 3, name: "Second Employer" },
        ]}
        initialEmployerId="2"
        vertical
        responsiveProviderLayout
        showProviderActions
        onEmployerChange={onEmployerChange}
      />,
    );

    const employer = screen.getByRole("combobox", { name: "Employer" });
    const launcher = screen.getByRole("region", {
      name: "Choose employer and provider",
    });
    fireEvent.keyDown(employer, { key: "ArrowDown" });

    const listbox = screen.getByRole("listbox", { name: "Employer" });
    const selectedOption = screen.getByRole("option", {
      name: "Example Employer",
    });
    const providerTrigger = screen.getByRole("button", {
      name: "SSS report actions",
    });

    expect(launcher).toContainElement(listbox);
    expect(listbox.className).toContain("max-h-56");
    expect(listbox.className).toContain("absolute");
    expect(
      listbox.compareDocumentPosition(providerTrigger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await waitFor(() => expect(selectedOption).toHaveFocus());

    fireEvent.keyDown(selectedOption, { key: "ArrowDown" });
    const nextOption = screen.getByRole("option", { name: "Second Employer" });
    expect(nextOption).toHaveFocus();
    fireEvent.click(nextOption);

    expect(onEmployerChange).toHaveBeenCalledWith("3");
    expect(employer).toHaveTextContent("Second Employer");
    expect(employer).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the employer list on Escape and outside pointer interaction", () => {
    render(
      <EmployerProviderLauncher
        providers={[{ label: "SSS", href: "/payments/contributions", provider: "sss" }]}
        employers={[{ id: 2, name: "Example Employer" }]}
        initialEmployerId="2"
        vertical
        responsiveProviderLayout
        showProviderActions
      />,
    );

    const employer = screen.getByRole("combobox", { name: "Employer" });
    fireEvent.click(employer);
    fireEvent.keyDown(
      screen.getByRole("option", { name: "Example Employer" }),
      { key: "Escape" },
    );
    expect(screen.queryByRole("listbox", { name: "Employer" })).not.toBeInTheDocument();
    expect(employer).toHaveFocus();

    fireEvent.click(employer);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("listbox", { name: "Employer" })).not.toBeInTheDocument();
  });

  it("keeps the empty employer status and disables its picker", () => {
    render(
      <EmployerProviderLauncher
        providers={[{ label: "SSS", href: "/payments/contributions", provider: "sss" }]}
        employers={[]}
        vertical
        responsiveProviderLayout
        showProviderActions
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("No employers available.");
    expect(screen.getByRole("combobox", { name: "Employer" })).toBeDisabled();
  });

  it("keeps the native employer selector outside the responsive contribution layout", () => {
    render(
      <EmployerProviderLauncher
        providers={[{ label: "SSS", href: "/payments/loans/sss-list" }]}
        employers={[{ id: 2, name: "Example Employer" }]}
        initialEmployerId="2"
      />,
    );

    expect(screen.getByLabelText("Employer").tagName).toBe("SELECT");
  });
});
