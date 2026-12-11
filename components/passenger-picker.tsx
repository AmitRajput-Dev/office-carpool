"use client";

import { useCarpool } from "./carpool-app";
import { inputClass } from "./ui";

export function PassengerPicker({ className = "" }: { className?: string }) {
  const { passengers, target, setActAs } = useCarpool();
  return (
    <select
      aria-label="Passenger"
      value={target ?? ""}
      onChange={(e) => setActAs(e.target.value || null)}
      className={`${inputClass} font-semibold ${className}`}
    >
      <option value="">{passengers.length ? "Choose a passenger…" : "No passengers yet. Add one in Driver tools."}</option>
      {passengers.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
