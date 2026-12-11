import { redirect } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import { CarpoolApp } from "@/components/carpool-app";
import { istToday } from "@/lib/carpool";
import { loadData, type AppData, type Me } from "@/lib/load-data";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: rider }] = await Promise.all([
    supabase.from("profiles").select("full_name, is_driver").eq("id", user.id).maybeSingle(),
    supabase.from("riders").select("id, name, approved, active").eq("user_id", user.id).maybeSingle(),
  ]);

  const me: Me = {
    userId: user.id,
    riderId: rider?.id ?? null,
    isDriver: profile?.is_driver ?? false,
    firstName: (rider?.name || profile?.full_name || "").split(" ")[0],
  };

  if (!me.isDriver && !(rider?.approved && rider.active)) return <Waiting email={user.email ?? ""} firstName={me.firstName} />;

  const { now, initial } = await loadInitial(supabase, me);
  return <CarpoolApp me={me} initial={initial} serverNow={now} />;
}

// Server-rendered "now" is handed to the client so the first render matches (departure locks depend on it).
async function loadInitial(supabase: Awaited<ReturnType<typeof createClient>>, me: Me): Promise<{ now: number; initial: AppData }> {
  const now = Date.now();
  return { now, initial: await loadData(supabase, me, istToday(now)) };
}

function Waiting({ email, firstName }: { email: string; firstName: string }) {
  return (
    <main className="mx-auto max-w-md">
      <header className="bg-hero rounded-b-[30px] px-6 pb-16 pt-[max(3rem,env(safe-area-inset-top))] text-white">
        <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.02em]">
          Hi{firstName ? ` ${firstName}` : ""} 👋
        </h1>
        <p className="mt-2 text-white/80">Madhapur → T-Hub Phase 2 · 6 km</p>
      </header>
      <section className="shadow-card relative mx-4 -mt-11 rounded-card border border-line bg-card p-6" aria-live="polite">
        <h2 className="text-xl font-extrabold tracking-[-0.02em]">Waiting for the driver to approve you</h2>
        <p className="mt-2 text-mut">
          You&apos;re signed in as <b className="font-semibold text-ink">{email}</b>. Once the driver approves you, you can
          book seats here.
        </p>
        <form action={signOut} className="mt-6">
          <button type="submit" className="press min-h-11 w-full rounded-xl border border-line bg-soft font-semibold text-mut">
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
