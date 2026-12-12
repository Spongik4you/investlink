import Link from "next/link";

/**
 * Hero.
 *
 * Fără „Join 5,000+ Investors Worldwide" și fără „$1/month": prima e o cifră
 * inventată, a doua promite o plată care nu există (înregistrarea e gratuită).
 * Anunțul de beta de mai jos spune adevărul despre preț.
 */
export default function Hero() {
  return (
    <section className="app-backdrop -mt-[76px] pt-[76px]">
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="stagger flex flex-col items-center text-center">
          <div className="glass-clear rounded-full px-4 py-[6px] text-xs font-semibold text-accent">
            Free while in beta
          </div>

          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight md:text-5xl">
            Where Investors, Startups and <br className="hidden md:block" />
            Experts Build the Future <br className="hidden md:block" />
            Together
          </h1>

          <p className="mt-4 max-w-2xl text-sm text-slate-600 md:text-base">
            One platform where startups find capital and specialists, investors
            find deal flow, and experts find work worth doing.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center rounded-full bg-accent bg-linear-to-b from-white/25 to-transparent px-6 py-3 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_6px_18px_rgb(10_102_232/0.3)] transition hover:bg-accent-hover active:scale-[0.97]"
            >
              Create your account →
            </Link>
            <Link
              href="/investors"
              className="glass-clear inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-slate-900 transition hover:brightness-105 active:scale-[0.97]"
            >
              Explore Opportunities
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
