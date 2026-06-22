"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { filterStationHistory } from "@/lib/station-history";

type StationNameInputProps = {
  value: string;
  onChange: (value: string) => void;
  history: string[];
  placeholder?: string;
};

export function StationNameInput({
  value,
  onChange,
  history,
  placeholder = "例如：华南物流园充电站",
}: StationNameInputProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(
    () => filterStationHistory(history, value),
    [history, value],
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(stationName: string) {
    onChange(stationName);
    setOpen(false);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <input
        required
        className="form-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => {
          if (history.length > 0) {
            setOpen(true);
          }
        }}
        onClick={() => {
          if (history.length > 0) {
            setOpen(true);
          }
        }}
        placeholder={placeholder}
        autoComplete="off"
      />

      {open && suggestions.length > 0 ? (
        <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg">
          <p className="px-3 py-1.5 text-xs text-zinc-500">常用充电站</p>
          {suggestions.map((stationName) => (
            <button
              key={stationName}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => handleSelect(stationName)}
              className="block w-full px-3 py-2 text-left text-sm text-zinc-800 transition hover:bg-emerald-50"
            >
              {stationName}
            </button>
          ))}
        </div>
      ) : null}

      {history.length > 0 ? (
        <p className="mt-1 text-xs text-zinc-500">点击输入框可快速选择历史充电站</p>
      ) : null}
    </div>
  );
}
