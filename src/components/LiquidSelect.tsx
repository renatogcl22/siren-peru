"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, MapPin, CircleDot } from "lucide-react";

export type LiquidSelectOption = {
  value: string;
  label: string;
};

export default function LiquidSelect({
  value,
  options,
  onChange,
  ariaLabel = "Seleccionar opción",
  fullWidth = false,
  icon = "pin",
}: {
  value: string;
  options: LiquidSelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  fullWidth?: boolean;
  icon?: "pin" | "dot";
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative z-30 ${fullWidth ? "w-full" : ""}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((prev) => !prev)}
        className={
          fullWidth
            ? "w-full flex items-center justify-between gap-2 text-sm font-medium bg-[#F5F5F7] hover:bg-[#EBEBEF] text-black rounded-xl px-4 py-3 transition cursor-pointer select-none"
            : "flex items-center gap-2 text-xs font-medium bg-[#F5F5F7] hover:bg-[#EBEBEF] text-black rounded-full px-3.5 py-1.5 transition cursor-pointer select-none"
        }
      >
        <span className="truncate">{selected?.label || value}</span>
        <ChevronDown
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 shrink-0 ${
            open ? "rotate-180" : ""
          }`}
          strokeWidth={1.6}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{
            background: "rgba(255, 255, 255, 0.88)",
            backdropFilter: "blur(24px) saturate(160%)",
            WebkitBackdropFilter: "blur(24px) saturate(160%)",
            boxShadow: "0 12px 32px -8px rgba(15, 23, 42, 0.1)",
          }}
          className={`absolute ${
            fullWidth ? "left-0 right-0 top-12" : "right-0 top-10 w-48"
          } z-50 rounded-[1.5rem] p-2 space-y-0.5 max-h-72 overflow-y-auto`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2 rounded-full text-left text-[13px] transition cursor-pointer ${
                  isSelected
                    ? "bg-[#F5F5F7] text-black font-medium"
                    : "text-[#3A3A3C] font-normal hover:bg-[#F5F5F7]/70"
                }`}
              >
                {icon === "pin" ? (
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? "text-black" : "text-gray-400"
                    }`}
                    strokeWidth={1.6}
                  />
                ) : (
                  <CircleDot
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? "text-black" : "text-gray-400"
                    }`}
                    strokeWidth={1.6}
                  />
                )}
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
