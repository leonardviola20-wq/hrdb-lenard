"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { clearSssContributionCreateIntent, startSssContributionCreateIntent } from "@/components/contribution-provider/sssContributionCreateIntent";

type Employer = { id: number; name: string };
type ProviderOption = { label: string; href: string; provider?: string };

function ProviderActions({
  provider,
  providerLabel,
  employerId,
  disabled,
  vertical,
  responsiveLayout,
  active,
}: {
  provider: string;
  providerLabel: string;
  employerId: string;
  disabled: boolean;
  vertical: boolean;
  responsiveLayout: boolean;
  active: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [navigationError, setNavigationError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const viewHref = `/reports/contributions/all?${new URLSearchParams({ provider, employerId })}`;

  useEffect(() => {
    if (!open) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={`relative flex min-w-0 flex-col gap-1 ${vertical ? "w-full" : ""} ${
        responsiveLayout && open ? "z-30" : ""
      }`}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={`${providerLabel} report actions`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-11 ${vertical || responsiveLayout ? "w-full" : "min-w-32"} items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-left text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 ${
          active ? "bg-blue-800 text-white" : "bg-blue-700 text-white hover:bg-blue-800"
        }`}
      >
        <span className="truncate">{providerLabel}</span>
        <ChevronRightIcon aria-hidden="true" className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      <div
        id={menuId}
        role="group"
        aria-label={`${providerLabel} report actions`}
        hidden={!open}
        className={`min-w-0 space-y-1 ${
          responsiveLayout
            ? "absolute left-0 right-0 top-full z-40 mt-1 w-full rounded-lg border border-blue-100 bg-white p-1 shadow-lg"
            : "border-l border-blue-200 pl-3"
        }`}
      >
        {provider === "sss" ? (
          <Link
            href={viewHref}
            onClick={(event) => {
              try {
                startSssContributionCreateIntent(employerId);
                setNavigationError("");
                setOpen(false);
              } catch (error) {
                event.preventDefault();
                setNavigationError(error instanceof Error ? error.message : "Unable to open the SSS contribution form.");
              }
            }}
            className="flex min-h-10 w-full min-w-0 items-center rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
          >
            New
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="block min-h-10 w-full cursor-not-allowed rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-400"
          >
            New
          </button>
        )}
        {navigationError && <p role="alert" className="px-3 py-2 text-xs text-rose-700">{navigationError}</p>}
        <Link
          href={viewHref}
          onClick={() => {
            clearSssContributionCreateIntent();
            setOpen(false);
            setNavigationError("");
          }}
          className="flex min-h-10 w-full min-w-0 items-center rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
        >
          View
        </Link>
      </div>
    </div>
  );
}

export default function EmployerProviderLauncher({
  providers,
  employers: initialEmployers,
  initialEmployerId,
  initialProvider,
  vertical = false,
  responsiveProviderLayout = false,
  stickyOnDesktop = false,
  showProviderActions = false,
  onEmployerChange,
}: {
  providers: ProviderOption[];
  employers?: Employer[];
  initialEmployerId?: string;
  initialProvider?: string;
  vertical?: boolean;
  responsiveProviderLayout?: boolean;
  stickyOnDesktop?: boolean;
  showProviderActions?: boolean;
  onEmployerChange?: (employerId: string) => void;
}) {
  const [loadedEmployers, setLoadedEmployers] = useState<Employer[]>([]);
  const [selectedEmployerId, setSelectedEmployerId] = useState(initialEmployerId ?? "");
  const [loading, setLoading] = useState(initialEmployers === undefined);
  const [error, setError] = useState("");
  const [employerOptionsOpen, setEmployerOptionsOpen] = useState(false);
  const [activeEmployerIndex, setActiveEmployerIndex] = useState(0);
  const router = useRouter();
  const employers = initialEmployers ?? loadedEmployers;
  const hasSelectedEmployer = employers.some((employer) => String(employer.id) === selectedEmployerId);
  const employerPickerRef = useRef<HTMLDivElement>(null);
  const employerTriggerRef = useRef<HTMLButtonElement>(null);
  const employerOptionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const employerOptionsId = useId();
  const employerLabelId = useId();
  const employerOptions = [
    { id: "", name: "Select an employer" },
    ...employers.map((employer) => ({
      id: String(employer.id),
      name: employer.name,
    })),
  ];
  const effectiveEmployerId = hasSelectedEmployer ? selectedEmployerId : "";
  const selectedEmployerIndex = Math.max(
    0,
    employerOptions.findIndex((option) => option.id === effectiveEmployerId),
  );
  const selectedEmployerName =
    employerOptions[selectedEmployerIndex]?.name ?? "Select an employer";

  useEffect(() => {
    if (initialEmployers !== undefined) return;

    const controller = new AbortController();
    fetch("/api/reports/sss/employers?summary=1", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json() as { employers?: Employer[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Unable to load employers.");
        if (!Array.isArray(data.employers)) throw new Error("Employer list response is invalid.");
        setLoadedEmployers(data.employers);
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load employers.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [initialEmployers]);

  useEffect(() => {
    if (!employerOptionsOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !employerPickerRef.current?.contains(event.target)) {
        setEmployerOptionsOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [employerOptionsOpen]);

  const openEmployerOptions = () => {
    if (loading || employers.length === 0) return;
    setActiveEmployerIndex(selectedEmployerIndex);
    setEmployerOptionsOpen(true);
    requestAnimationFrame(() => employerOptionRefs.current[selectedEmployerIndex]?.focus());
  };

  const handleEmployerTriggerKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openEmployerOptions();
    }
  };

  const handleEmployerOptionKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown") {
      nextIndex = (index + 1) % employerOptions.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = (index - 1 + employerOptions.length) % employerOptions.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = employerOptions.length - 1;
    } else if (event.key === "Escape") {
      event.preventDefault();
      setEmployerOptionsOpen(false);
      employerTriggerRef.current?.focus();
    } else if (event.key === "Tab") {
      setEmployerOptionsOpen(false);
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveEmployerIndex(nextIndex);
      employerOptionRefs.current[nextIndex]?.focus();
    }
  };

  const selectEmployer = (employerId: string) => {
    setSelectedEmployerId(employerId);
    onEmployerChange?.(employerId);
    setEmployerOptionsOpen(false);
    employerTriggerRef.current?.focus();
  };

  const openProvider = (provider: ProviderOption) => {
    if (!hasSelectedEmployer) return;
    const params = new URLSearchParams({ employerId: selectedEmployerId });
    if (provider.provider) params.set("provider", provider.provider);
    router.push(`${provider.href}?${params.toString()}`);
  };

  return (
    <section aria-label="Choose employer and provider" className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${vertical ? "flex flex-col gap-4" : "mb-5 sm:flex sm:items-end sm:gap-4"} ${stickyOnDesktop ? "lg:sticky lg:top-4 lg:self-start" : ""}`}>
      <div
        ref={responsiveProviderLayout ? employerPickerRef : undefined}
        className={`min-w-0 flex-1 ${
          responsiveProviderLayout
            ? `relative ${employerOptionsOpen ? "z-40" : ""}`
            : ""
        }`}
      >
        <label id={employerLabelId} htmlFor="provider-launcher-employer" className="mb-1 block text-sm font-medium text-slate-700">
          Employer
        </label>
        {responsiveProviderLayout ? (
          <>
            <button
              ref={employerTriggerRef}
              id="provider-launcher-employer"
              type="button"
              role="combobox"
              aria-labelledby={employerLabelId}
              aria-haspopup="listbox"
              aria-controls={employerOptionsId}
              aria-expanded={employerOptionsOpen}
              disabled={loading || employers.length === 0}
              onClick={() => {
                if (employerOptionsOpen) {
                  setEmployerOptionsOpen(false);
                } else {
                  openEmployerOptions();
                }
              }}
              onKeyDown={handleEmployerTriggerKeyDown}
              className="flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100"
            >
              <span className="min-w-0 truncate">
                {loading ? "Loading employers..." : selectedEmployerName}
              </span>
              <ChevronDownIcon
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                  employerOptionsOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {employerOptionsOpen && (
              <div
                id={employerOptionsId}
                role="listbox"
                aria-label="Employer"
                className="absolute inset-x-0 top-full z-50 mt-2 max-h-56 overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
              >
                {employerOptions.map((option, index) => (
                  <button
                    key={option.id || "placeholder"}
                    ref={(element) => {
                      employerOptionRefs.current[index] = element;
                    }}
                    type="button"
                    role="option"
                    aria-selected={option.id === effectiveEmployerId}
                    onFocus={() => setActiveEmployerIndex(index)}
                    onKeyDown={(event) => handleEmployerOptionKeyDown(event, index)}
                    onClick={() => selectEmployer(option.id)}
                    className={`flex min-h-9 w-full items-center rounded-md px-3 py-2 text-left text-sm ${
                      activeEmployerIndex === index
                        ? "bg-blue-50 text-blue-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option.name}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <select
            id="provider-launcher-employer"
            value={hasSelectedEmployer ? selectedEmployerId : ""}
            disabled={loading || employers.length === 0}
            onChange={(event) => {
              const employerId = event.target.value;
              setSelectedEmployerId(employerId);
              onEmployerChange?.(employerId);
            }}
            className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-slate-100"
          >
            <option value="">{loading ? "Loading employers..." : "Select an employer"}</option>
            {employers.map((employer) => (
              <option key={employer.id} value={String(employer.id)}>{employer.name}</option>
            ))}
          </select>
        )}
        {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p>}
        {!loading && !error && employers.length === 0 && (
          <p role="status" className="mt-2 text-sm text-slate-600">No employers available.</p>
        )}
      </div>
      <div className={`gap-2 ${responsiveProviderLayout ? "grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1" : `flex ${vertical ? "flex-col" : "mt-3 flex-wrap sm:mt-0"}`}`}>
        {providers.map((provider) => {
          const key = `${provider.href}:${provider.provider ?? provider.label}`;
          const isActive = initialProvider === provider.provider;

          if (showProviderActions && provider.provider) {
            return (
              <ProviderActions
                key={key}
                provider={provider.provider}
                providerLabel={provider.label}
                employerId={selectedEmployerId}
                disabled={!hasSelectedEmployer}
                vertical={vertical}
                responsiveLayout={responsiveProviderLayout}
                active={isActive}
              />
            );
          }

          return (
            <button
              key={key}
              type="button"
              disabled={!hasSelectedEmployer}
              onClick={() => openProvider(provider)}
              aria-pressed={isActive}
              className={`min-h-11 min-w-24 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 ${responsiveProviderLayout ? "w-full" : ""} ${
                isActive ? "bg-blue-800 text-white" : "bg-blue-700 text-white hover:bg-blue-800"
              }`}
            >
              {provider.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
