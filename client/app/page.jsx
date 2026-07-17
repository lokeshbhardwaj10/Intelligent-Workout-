import Link from 'next/link';

const highlights = [
  {
    title: 'Live slot insights',
    description: 'See availability and pricing update instantly as demand changes.',
    icon: '⚡',
  },
  {
    title: 'Flexible booking',
    description: 'Reserve the perfect session in a few taps and keep a clear history.',
    icon: '📅',
  },
  {
    title: 'Admin control center',
    description: 'Monitor centers, surge pricing, bookings, and growth from one place.',
    icon: '📊',
  },
];

const steps = [
  { title: 'Pick a center', description: 'Choose a gym near you and browse todays availability.' },
  { title: 'Secure your slot', description: 'Book instantly with transparent pricing and live updates.' },
  { title: 'Show up and train', description: 'Keep everything organized from your personal booking dashboard.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen pb-16">
      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/85 shadow-[0_30px_100px_rgba(15,23,42,0.08)] backdrop-blur-xl">
          <div className="grid gap-10 p-8 lg:grid-cols-[1.05fr_0.95fr] lg:p-12">
            <div className="flex flex-col justify-center">
              <div className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm font-medium text-slate-700">
                ✨ Production-ready fitness booking platform
              </div>
              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Reserve your next workout with confidence.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
                FlipFit+ makes gym reservations feel effortless with real-time availability, surge-aware pricing, and a polished experience for both members and admins.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/auth/register" className="rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-slate-700">
                  Create account
                </Link>
                <Link href="/centers" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:bg-slate-100">
                  Browse centers
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-4 text-sm text-slate-600">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-semibold text-slate-900">24/7 access</p>
                  <p>Book whenever you want</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="font-semibold text-slate-900">Flexible plans</p>
                  <p>Normal and VIP experiences</p>
                </div>
              </div>
            </div>

            <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white shadow-[0_25px_80px_rgba(15,23,42,0.25)]">
              <div className="rounded-[1.25rem] border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-300">Live status</p>
                    <p className="mt-1 text-xl font-semibold">Peak-hour demand</p>
                  </div>
                  <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm font-semibold text-emerald-300">
                    Active
                  </span>
                </div>
                <div className="mt-6 space-y-3">
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">Sunrise Fitness</p>
                      <span className="text-sm text-slate-300">3 slots left</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">Updated 2 mins ago</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">Power House</p>
                      <span className="text-sm text-slate-300">Surge x1.25</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">Higher demand in the evening</p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">Urban Flow</p>
                      <span className="text-sm text-slate-300">VIP premium</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">Priority access for members</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {highlights.map((item) => (
            <div key={item.title} className="rounded-[1.5rem] border border-slate-200/80 bg-white/80 p-6 shadow-sm backdrop-blur">
              <div className="text-3xl">{item.icon}</div>
              <h2 className="mt-4 text-xl font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm leading-7 text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-slate-200/80 bg-slate-900 p-8 text-white shadow-[0_20px_60px_rgba(15,23,42,0.18)] lg:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-400">How it works</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A smoother experience from first click to final check-in.</h2>
            </div>
            <Link href="/auth/register" className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100">
              Get started today
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <div key={step.title} className="rounded-[1.25rem] border border-white/10 bg-white/10 p-5">
                <p className="text-sm font-semibold text-slate-300">0{index + 1}</p>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-300">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
