import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const DocumentIcon = () => (
  <Icon>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M10 12h5M10 16h5" />
  </Icon>
);

export const DnaIcon = () => (
  <Icon>
    <path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 3-10 3-10 9" />
    <path d="M9 7h6M9 17h6" />
  </Icon>
);

export const MemoryIcon = () => (
  <Icon>
    <path d="M4 6h16v12H4z" />
    <path d="M8 10h8M8 14h5" />
    <path d="M4 6l3-3h10l3 3" />
  </Icon>
);

export const SearchIcon = () => (
  <Icon>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-4.5-4.5" />
  </Icon>
);

export const DoctorIcon = () => (
  <Icon>
    <circle cx="12" cy="7" r="3.5" />
    <path d="M5 21c0-4 3-7 7-7s7 3 7 7" />
    <path d="M12 16v3M10.5 17.5h3" />
  </Icon>
);

export const ShieldIcon = () => (
  <Icon>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </Icon>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 h-4 w-4 flex-none text-sage" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 10.5l4 4 8-9" />
  </svg>
);
