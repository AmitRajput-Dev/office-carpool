import Link from "next/link";
import { redirect } from "next/navigation";
import { sendMagicLink } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  link: "That sign-in link didn't work. It may have expired, or been opened in a different browser. Request a new one.",
  email_address_not_authorized: "Email sign-in isn't open to this address yet. Ask the driver.",
  over_email_send_rate_limit: "Too many sign-in emails were sent. Wait a while and try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/");

  const { sent, error } = await searchParams;
  const sentTo = typeof sent === "string" ? sent : null;
  const errorText = typeof error === "string" ? (ERRORS[error] ?? "Something went wrong. Try again.") : null;

  return (
    <main className="mx-auto max-w-md">
      <header className="bg-hero rounded-b-[30px] px-6 pb-16 pt-[max(3rem,env(safe-area-inset-top))] text-white">
        <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.02em]">Office Carpool</h1>
        <p className="mt-2 text-white/80">Madhapur → T-Hub Phase 2 · 6 km · 20–30 min</p>
      </header>

      <section className="shadow-card relative mx-4 -mt-11 rounded-card border border-line bg-card p-6">
        {sentTo ? (
          <div aria-live="polite">
            <h2 className="text-xl font-extrabold tracking-[-0.02em]">Check your email</h2>
            <p className="mt-2 text-mut">
              We sent a sign-in link to <b className="font-semibold text-ink">{sentTo}</b>. Open it on this phone, in
              this browser.
            </p>
            <Link href="/login" className="mt-4 inline-flex min-h-11 items-center font-semibold text-pm">
              Use a different email
            </Link>
          </div>
        ) : (
          <form action={sendMagicLink}>
            <h2 className="text-xl font-extrabold tracking-[-0.02em]">Sign in</h2>
            <p className="mt-1 text-mut">We&apos;ll email you a link. No password needed.</p>
            <label htmlFor="email" className="mt-5 block text-sm font-semibold">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              className="mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-soft px-4 text-base outline-none focus:border-pm focus:ring-2 focus:ring-pm/30"
            />
            {errorText && (
              <p role="alert" className="mt-3 rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad">
                {errorText}
              </p>
            )}
            <button
              type="submit"
              className="press mt-5 min-h-[50px] w-full rounded-[14px] bg-ink font-bold text-page"
            >
              Email me a sign-in link
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
