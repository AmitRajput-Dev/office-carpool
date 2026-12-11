import Link from "next/link";
import { redirect } from "next/navigation";
import { sendMagicLink, signInWithGoogle } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

const ERRORS: Record<string, string> = {
  email: "Enter a valid email address.",
  google: "Google sign-in didn't start. Try again.",
  link: "That sign-in link didn't work. It may have expired, or been opened in a different browser. Request a new one.",
  email_address_not_authorized: "Email sign-in isn't open to this address yet. Ask the driver.",
  over_email_send_rate_limit: "Too many sign-in emails were sent. Wait a while and try again.",
};

async function googleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      next: { revalidate: 300 },
    });
    const settings: { external?: { google?: boolean } } = await res.json();
    return settings.external?.google === true;
  } catch (err) {
    console.error("Could not read Supabase auth settings", err);
    return false;
  }
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/");

  const [{ sent, error }, withGoogle] = await Promise.all([searchParams, googleEnabled()]);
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
          <>
            <h2 className="text-xl font-extrabold tracking-[-0.02em]">Sign in</h2>
            {withGoogle && (
              <form action={signInWithGoogle} className="mt-4">
                <button
                  type="submit"
                  className="press flex min-h-[50px] w-full items-center justify-center gap-3 rounded-[14px] bg-ink font-bold text-page"
                >
                  <GoogleMark />
                  Continue with Google
                </button>
              </form>
            )}
          <form action={sendMagicLink}>
            <p className={withGoogle ? "mt-6 text-sm font-semibold text-mut" : "mt-1 text-mut"}>
              {withGoogle ? "Or get a sign-in link by email" : "We'll email you a link. No password needed."}
            </p>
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
              className={`press mt-5 min-h-[50px] w-full rounded-[14px] font-bold ${withGoogle ? "border border-line bg-soft" : "bg-ink text-page"}`}
            >
              Email me a sign-in link
            </button>
          </form>
          </>
        )}
      </section>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
