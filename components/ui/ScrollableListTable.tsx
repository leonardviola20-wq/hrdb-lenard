import type { CSSProperties, ReactNode } from "react";

type Props = {
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  /** Inline style for the table surface; needed when a minimum width must beat the global 100% rule. */
  contentStyle?: CSSProperties;
  footer?: ReactNode;
  header?: ReactNode;
  rowsClassName?: string;
};

export default function ScrollableListTable({
  ariaLabel,
  children,
  className = "",
  contentClassName = "",
  contentStyle,
  footer,
  header,
  rowsClassName = "",
}: Props) {
  return (
    <div className={`list-card-table-scroll flex max-w-full min-w-0 ${className}`}>
      <div role="table" aria-label={ariaLabel} className={`list-card-table-content max-w-full min-w-0 ${contentClassName}`} style={contentStyle}>
        {header && <div role="rowgroup" className="list-card-table-header">{header}</div>}
        <div role="rowgroup" aria-label={`${ariaLabel} rows`} className={`list-card-table-rows ${rowsClassName}`}>
          {children}
        </div>
        {footer && <div role="rowgroup" className="list-card-table-footer">{footer}</div>}
      </div>
    </div>
  );
}
