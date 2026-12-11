import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, type Booking, type LedgerRow, type Payment, type Plan, type Rider, type Settings } from "./carpool";
import type { Database } from "./supabase/database.types";

export type AppData = {
  settings: Settings;
  riders: Rider[];
  bookings: Booking[];
  plans: Plan[];
  ledger: LedgerRow[];
  payments: Payment[];
};

export type Me = {
  userId: string;
  riderId: string | null;
  isDriver: boolean;
  firstName: string;
};

export async function loadData(supabase: SupabaseClient<Database>, me: Me, today: string): Promise<AppData> {
  // The ledger view returns every rider, but riders only see their own payments, so other rows are wrong for them.
  const ledgerQuery = supabase.from("ledger").select("*");
  const [settings, riders, bookings, plans, ledger, payments] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase.from("riders").select("*").order("created_at"),
    supabase.from("bookings").select("*").gte("ride_date", today).lte("ride_date", addDays(today, 21)).order("created_at"),
    supabase.from("plans").select("*"),
    me.isDriver ? ledgerQuery : ledgerQuery.eq("rider_id", me.riderId ?? ""),
    supabase.from("payments").select("*").order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(50),
  ]);

  const failed = [settings, riders, bookings, plans, ledger, payments].find((r) => r.error);
  if (failed?.error) throw new Error(`Could not load carpool data: ${failed.error.message}`);

  return {
    settings: settings.data!,
    riders: riders.data ?? [],
    bookings: bookings.data ?? [],
    plans: plans.data ?? [],
    ledger: ledger.data ?? [],
    payments: payments.data ?? [],
  };
}
