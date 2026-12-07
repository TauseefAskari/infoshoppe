import { Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';

export default function AuthLayout({
  title,
  description,
  asideTitle,
  asideDescription,
  switchPrompt,
  switchLabel,
  switchTo,
  children,
}) {
  return (
    <div className="container-page py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-[1080px] overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-card md:grid-cols-[0.92fr_1.08fr] md:rounded-3xl">
        <aside className="relative isolate hidden overflow-hidden bg-ink text-white md:flex md:min-h-[620px] md:flex-col md:justify-between md:px-12 md:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-64 w-64 rounded-full border border-brand/40"
          />

          <Link
            to="/"
            aria-label="Info Shoppee home"
            className="w-fit rounded-md bg-white p-2 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <img src={logo} alt="Info Shoppee" className="h-9 w-auto sm:h-10" />
          </Link>

          <div className="relative z-10 mt-10 max-w-md md:mt-16">
            <h2 className="max-w-[13ch] text-3xl font-semibold leading-tight tracking-[-0.035em] text-white sm:text-4xl">
              {asideTitle}
            </h2>
            <p className="mt-4 max-w-[38ch] text-sm leading-6 text-white/75 sm:text-base">
              {asideDescription}
            </p>

            <div className="mt-8 hidden items-center gap-4 border-t border-white/15 pt-6 md:flex">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 text-red-300">
                <Cpu size={25} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <p className="text-sm leading-5 text-white/75">
                <span className="block font-medium text-white">Info Shoppee</span>
                IT &amp; computer hardware in Lucknow
              </p>
            </div>
          </div>

          <p className="relative z-10 mt-8 text-xs font-medium tracking-wide text-white/55">
            CHANGE THE DIFFERENCE
          </p>
        </aside>

        <section className="px-6 py-9 sm:px-10 sm:py-11 md:px-14 md:py-14" aria-labelledby="auth-title">
          <div className="mx-auto w-full max-w-[420px]">
            <header className="mb-8 sm:mb-10">
              <h1 id="auth-title" className="text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
                {title}
              </h1>
              <p className="mt-3 max-w-[38ch] text-sm leading-6 text-ink/70 sm:text-base">
                {description}
              </p>
            </header>

            {children}

            <p className="mt-7 border-t border-ink/10 pt-6 text-sm text-ink/70">
              {switchPrompt}{' '}
              <Link
                to={switchTo}
                className="font-semibold text-brand underline decoration-brand/40 underline-offset-4 transition-colors hover:text-brand-deep hover:decoration-brand focus-visible:rounded-sm"
              >
                {switchLabel}
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
