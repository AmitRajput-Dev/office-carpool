import type { ComponentProps, ReactNode } from "react";
import { avatarColour, initials } from "@/lib/carpool";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-card border border-line bg-card shadow-card ${className}`} {...props} />;
}

export function Section({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-3 pt-7">
      <h2 className="mb-3 flex items-center justify-between gap-2.5 text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
        {title}
        {action}
      </h2>
      {children}
    </section>
  );
}

export function Avatar({ id, name }: { id: string; name: string }) {
  return (
    <span
      className="grid size-8 flex-none place-items-center rounded-full text-xs font-extrabold text-white"
      style={{ background: avatarColour(id) }}
    >
      {initials(name)}
    </span>
  );
}

export const inputClass =
  "block min-h-[46px] w-full rounded-xl border border-line bg-soft px-3 text-base outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-am";

export const primaryButton =
  "press min-h-11 w-full rounded-xl bg-ink px-4 font-bold text-page disabled:opacity-45";

export const softButton =
  "press min-h-11 rounded-xl border border-line bg-card px-4 font-bold disabled:opacity-45";
