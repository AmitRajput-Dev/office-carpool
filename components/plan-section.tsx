"use client";

import { useState } from "react";
import { PLAN_OPTIONS, rupees, slotsFor, WEEKDAYS, type PlanChoice, type Weekday } from "@/lib/carpool";
import { useCarpool } from "./carpool-app";
import { PassengerPicker } from "./passenger-picker";
import { Card, Section } from "./ui";

type Days = Record<Weekday, PlanChoice>;

const OFF_WEEK: Days = { mon: "off", tue: "off", wed: "off", thu: "off", fri: "off" };

const PRESETS: [PlanChoice, string][] = [
  ["both", "Both ways, Mon–Fri"],
  ["to", "Mornings only"],
  ["back", "Evenings only"],
  ["off", "Clear all"],
];

const SELECTED: Record<PlanChoice, string> = {
  off: "bg-card text-ink font-extrabold shadow-[0_1px_3px_rgb(0_0_0/0.12)]",
  to: "bg-am text-[#1d1300] font-extrabold",
  back: "bg-pm text-white font-extrabold",
  both: "bg-[linear-gradient(135deg,var(--am)_0_50%,var(--pm)_50%)] text-white font-extrabold [text-shadow:0_1px_2px_#0007]",
};

export function PlanSection() {
  const { supabase, me, data, target, nameOf, busy, run } = useCarpool();
  const [draft, setDraft] = useState<{ for: string; days: Days } | null>(null);

  const plan = data.plans.find((p) => p.rider_id === target);
  const saved: Days = plan ? { mon: plan.mon, tue: plan.tue, wed: plan.wed, thu: plan.thu, fri: plan.fri } : OFF_WEEK;
  const days = target && draft?.for === target ? draft.days : saved;
  const dirty = WEEKDAYS.some(([k]) => days[k] !== saved[k]);
  const rides = WEEKDAYS.reduce((n, [k]) => n + slotsFor(days[k]).length, 0);
  const fare = data.settings.fare;
  const disabled = !target;

  const edit = (next: Partial<Days>): void => {
    if (target) setDraft({ for: target, days: { ...days, ...next } });
  };

  const save = (): Promise<void> =>
    run(
      "plan",
      async () => {
        const { error } = await supabase.from("plans").upsert({ rider_id: target!, ...days, updated_at: new Date().toISOString() });
        if (error) throw error;
        const { data: made, error: applyError } = await supabase.rpc("apply_plan", { p_rider: target! });
        if (applyError) throw applyError;
        return made ? `Plan saved · ${made} seat${made === 1 ? "" : "s"} booked this week` : "Plan saved";
      },
      "Couldn't save the plan.",
    );

  return (
    <Section id="plan" title="Weekly plan">
      <Card className="p-[18px]">
        {me.isDriver && <PassengerPicker className="mb-3" />}
        <p className="mb-3.5 text-sm text-mut">
          {me.isDriver ? (
            target ? (
              `Setting ${nameOf(target)}'s regular days.`
            ) : (
              "Choose a passenger to set their regular days."
            )
          ) : (
            <>
              Pick your regular days. <b>Office</b> = morning ride, <b>Home</b> = evening ride, <b>Both</b> = both ways.
              Seats book automatically every week.
            </>
          )}
        </p>
        <div className="grid gap-2">
          {WEEKDAYS.map(([key, label]) => (
            <div key={key} className="grid grid-cols-[2.8em_minmax(0,1fr)] items-center gap-2.5">
              <b className="text-[15px] font-extrabold">{label}</b>
              <div role="group" aria-label={label} className="grid grid-cols-4 gap-1 rounded-[14px] bg-soft p-1">
                {PLAN_OPTIONS.map(([value, text]) => {
                  const on = days[key] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      disabled={disabled}
                      onClick={() => edit({ [key]: value })}
                      className={`press min-h-10 rounded-[10px] px-0.5 text-sm disabled:opacity-45 ${on ? SELECTED[value] : "font-semibold text-mut"}`}
                    >
                      {text}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3.5 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {PRESETS.map(([value, text]) => (
            <button
              key={value}
              type="button"
              disabled={disabled}
              onClick={() => edit({ mon: value, tue: value, wed: value, thu: value, fri: value })}
              className="press min-h-10 flex-none rounded-full bg-soft px-4 text-sm font-semibold disabled:opacity-45"
            >
              {text}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <div className="flex-[1_1_180px] text-sm">
            {rides ? (
              <>
                <b className="block text-[17px] tabular-nums">
                  {rides} ride{rides === 1 ? "" : "s"} a week
                </b>
                <span className="text-mut tabular-nums">
                  ≈ {rupees(rides * fare)}/week · {rupees(rides * fare * 4.3)}/month
                </span>
              </>
            ) : (
              <>
                <b className="block text-[17px]">No regular days</b>
                <span className="text-mut">You can still book single trips above.</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={save}
            disabled={disabled || !dirty || busy === "plan"}
            className="press min-h-[50px] rounded-[14px] border border-line px-[22px] font-bold enabled:border-ink enabled:bg-ink enabled:text-page disabled:text-mut"
          >
            {dirty ? "Save plan" : "Saved ✓"}
          </button>
        </div>
      </Card>
    </Section>
  );
}
