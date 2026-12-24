import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Dumbbell,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Member Management",
    description: "Manage member profiles, memberships and renewals from one place.",
  },
  {
    icon: Activity,
    title: "Smart Attendance",
    description: "Track gym visits and understand member engagement.",
  },
  {
    icon: BarChart3,
    title: "Business Analytics",
    description: "Monitor revenue, growth and your gym's performance.",
  },
  {
    icon: Zap,
    title: "AI Automation",
    description: "Use intelligent insights to improve retention and operations.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#090B10] text-white">

            {/* Premium Navigation */}
      <nav className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#090B10]/90 px-5 py-4 shadow-lg shadow-black/10 backdrop-blur-2xl sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">

          {/* Logo */}
          <a href="#" className="group flex items-center gap-3">
            <div className="rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500 to-blue-700 p-2.5 shadow-lg shadow-blue-900/30 transition-transform duration-300 group-hover:scale-105">
              <Dumbbell size={22} className="text-white" />
            </div>

            <div>
              <div className="text-2xl font-extrabold tracking-tight text-white">
                Gym<span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">OS</span>
              </div>
              <p className="-mt-0.5 text-[9px] font-semibold uppercase tracking-[0.25em] text-gray-500">
                Management Suite
              </p>
            </div>
          </a>

          {/* Navigation Links */}
          <div className="hidden items-center gap-9 text-sm font-medium text-gray-400 md:flex">
            <a href="#features" className="transition-colors hover:text-blue-400">
              Features
            </a>
            <a href="#benefits" className="transition-colors hover:text-blue-400">
              Benefits
            </a>
            <a href="#pricing" className="transition-colors hover:text-blue-400">
              Pricing
            </a>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-300 transition-colors hover:text-white sm:inline-flex"
            >
              Sign In
            </a>

            <a
              href="/register"
              className="group inline-flex items-center gap-2 rounded-xl border border-blue-400/20 bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/25 transition-all duration-300 hover:-translate-y-0.5 hover:from-blue-500 hover:to-cyan-500 hover:shadow-blue-500/20 sm:px-5"
            >
              Get Started
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </nav>

      {/* Premium Hero Section */}
      <section className="relative isolate overflow-hidden px-5 py-20 sm:px-8 sm:py-24 lg:py-32">

        {/* Background Effects */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-blue-600/[0.12] blur-[120px]" />
          <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-cyan-500/[0.08] blur-[120px]" />
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:32px_32px] opacity-30" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">

          {/* Hero Content */}
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-blue-500/20 bg-blue-500/[0.08] px-4 py-2 text-xs font-semibold tracking-wide text-blue-300 shadow-lg shadow-blue-950/10 sm:text-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-400" />
              </span>
              <Zap size={15} />
              The Future of Gym Management
            </div>

            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Run Your Gym.
              <br />
              Grow Your
              <br />
              <span className="bg-gradient-to-r from-blue-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent">
                Business.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-gray-400 sm:text-lg">
              Manage members, automate operations, track revenue and make
              smarter business decisions — all from one powerful gym
              management platform.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a
                href="/register"
                className="group inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-950/30 transition-all duration-300 hover:-translate-y-1 hover:from-blue-500 hover:to-cyan-500 hover:shadow-blue-500/20"
              >
                Start Growing Today
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </a>

              <a
                href="#features"
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-7 py-4 text-sm font-semibold text-gray-300 transition-all duration-300 hover:border-blue-500/30 hover:bg-blue-500/[0.07] hover:text-white"
              >
                Explore Features
              </a>
            </div>

            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-xs font-medium text-gray-400 sm:text-sm">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-blue-400" />
                All-in-one platform
              </span>

              <span className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-blue-400" />
                Secure gym management
              </span>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div className="relative mx-auto w-full max-w-xl">

            <div className="pointer-events-none absolute -inset-5 rounded-[2rem] bg-blue-500/[0.08] blur-3xl" />

            <div className="relative overflow-hidden rounded-3xl border border-white/[0.10] bg-gradient-to-br from-[#182131] via-[#111722] to-[#0D1119] p-5 shadow-2xl shadow-black/40 sm:p-7">

              {/* Preview Header */}
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                    <p className="text-xs font-medium text-gray-400">
                      LIVE PREVIEW
                    </p>
                  </div>

                  <h2 className="mt-2 text-xl font-bold text-white sm:text-2xl">
                    Gym Overview
                  </h2>
                </div>

                <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">
                  <Activity size={23} />
                </div>
              </div>

              {/* Stats */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
                {[
                  ["Total Members", "1,248"],
                  ["Monthly Revenue", "₹2.4L"],
                  ["Today's Attendance", "186"],
                  ["Pending Payments", "₹18,500"],
                ].map(([label, value], index) => (
                  <div
                    key={label}
                    className="group rounded-2xl border border-white/[0.06] bg-[#090D15]/80 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/30 sm:p-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-medium text-gray-500 sm:text-xs">
                        {label}
                      </p>

                      <span className="h-1.5 w-1.5 rounded-full bg-blue-400/70" />
                    </div>

                    <h3 className="mt-4 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                      {value}
                    </h3>

                    <p className="mt-2 text-[10px] font-medium text-blue-400">
                      Sample data
                    </p>
                  </div>
                ))}
              </div>

              {/* AI Insights */}
              <div className="mt-4 rounded-2xl border border-blue-500/15 bg-gradient-to-r from-blue-500/[0.10] to-cyan-500/[0.04] p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl border border-blue-400/20 bg-blue-500/15 p-3 text-blue-400">
                    <Zap size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">
                      AI Business Insights
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      Turn gym data into smarter business decisions.
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-center text-[10px] text-gray-600">
                Illustrative dashboard preview · Sample data
              </p>
            </div>
          </div>
        </div>
      </section>

            {/* Premium Features Section */}
      <section
        id="features"
        className="relative overflow-hidden border-t border-white/[0.07] px-5 py-24 sm:px-8 lg:py-28"
      >
        {/* Background Glow */}
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/[0.07] blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">

          {/* Section Heading */}
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/[0.07] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
              <Zap size={14} />
              Powerful Features
            </div>

            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Everything Your Gym Needs.
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                All in One Place.
              </span>
            </h2>

            <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
              Spend less time managing operations and more time growing your
              fitness business with one connected platform.
            </p>
          </div>

          {/* Feature Cards */}
          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="group relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#171F2D] via-[#121925] to-[#0D121B] p-7 shadow-xl shadow-black/10 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30 hover:shadow-2xl hover:shadow-blue-950/20"
                >
                  {/* Hover Glow */}
                  <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-blue-500/[0.04] blur-3xl transition-all duration-500 group-hover:bg-blue-500/[0.14]" />

                  <div className="relative">

                    {/* Card Number */}
                    <div className="flex items-center justify-between">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-blue-700/10 text-blue-400 shadow-inner transition-all duration-300 group-hover:scale-110 group-hover:border-blue-400/40">
                        <Icon size={26} />
                      </div>

                      <span className="text-xs font-bold tracking-widest text-gray-700">
                        0{index + 1}
                      </span>
                    </div>

                    {/* Content */}
                    <h3 className="mt-8 text-lg font-bold text-white transition-colors group-hover:text-blue-300">
                      {feature.title}
                    </h3>

                    <p className="mt-3 min-h-[84px] text-sm leading-7 text-gray-400">
                      {feature.description}
                    </p>

                    {/* Bottom Accent */}
                    <div className="mt-7 flex items-center gap-2">
                      <div className="h-1 w-8 rounded-full bg-blue-500 transition-all duration-300 group-hover:w-14" />
                      <div className="h-1 w-2 rounded-full bg-blue-500/30" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Message */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 border-t border-white/[0.06] pt-8 text-xs font-medium text-gray-500 sm:text-sm">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-blue-400" />
              One connected platform
            </span>

            <span className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-blue-400" />
              Secure business management
            </span>

            <span className="flex items-center gap-2">
              <Zap size={16} className="text-blue-400" />
              Intelligent insights
            </span>
          </div>
        </div>
      </section>

            {/* Premium Benefits Section */}
      <section
        id="benefits"
        className="relative overflow-hidden border-t border-white/[0.07] px-5 py-24 sm:px-8 lg:py-28"
      >
        <div className="pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full bg-blue-600/[0.06] blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">

          {/* Heading */}
          <div className="grid gap-10 lg:grid-cols-2 lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/[0.07] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
                <Activity size={14} />
                Built for Gym Owners
              </div>

              <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Your Gym.
                <br />
                <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  Your Growth.
                </span>
              </h2>
            </div>

            <p className="max-w-xl text-sm leading-8 text-gray-400 sm:text-base lg:pb-2">
              Running a fitness business involves more than managing
              memberships. GymOS brings your operations, finances, people,
              and insights together so you can focus on building a stronger
              business.
            </p>
          </div>

          {/* Benefits Grid */}
          <div className="mt-16 grid gap-5 md:grid-cols-3">

            {/* Benefit 1 */}
            <div className="group rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] to-[#0E141E] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400 transition-transform duration-300 group-hover:scale-110">
                <Users size={27} />
              </div>

              <h3 className="mt-8 text-xl font-bold text-white">
                Take Control of Operations
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-400">
                Manage members, memberships, attendance, trainers, and daily
                gym activities from one organized workspace.
              </p>

              <div className="mt-7 flex items-center gap-2 text-xs font-semibold text-blue-400">
                <CheckCircle2 size={15} />
                Everything connected
              </div>
            </div>

            {/* Benefit 2 */}
            <div className="group rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] to-[#0E141E] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-400 transition-transform duration-300 group-hover:scale-110">
                <BarChart3 size={27} />
              </div>

              <h3 className="mt-8 text-xl font-bold text-white">
                Understand Your Business
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-400">
                Track revenue, expenses, payments, renewals, and business
                performance with meaningful analytics.
              </p>

              <div className="mt-7 flex items-center gap-2 text-xs font-semibold text-cyan-400">
                <CheckCircle2 size={15} />
                Clear business visibility
              </div>
            </div>

            {/* Benefit 3 */}
            <div className="group rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#172131] to-[#0E141E] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-400/20 bg-indigo-500/10 text-indigo-400 transition-transform duration-300 group-hover:scale-110">
                <Zap size={27} />
              </div>

              <h3 className="mt-8 text-xl font-bold text-white">
                Make Smarter Decisions
              </h3>

              <p className="mt-4 text-sm leading-7 text-gray-400">
                Use AI-powered business insights to understand important
                trends and identify opportunities for improvement.
              </p>

              <div className="mt-7 flex items-center gap-2 text-xs font-semibold text-indigo-400">
                <CheckCircle2 size={15} />
                AI-powered insights
              </div>
            </div>

          </div>

          {/* Closing Banner */}
          <div className="mt-8 overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-r from-blue-600/15 via-[#142039] to-cyan-500/10 p-8 sm:p-10">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
                  One Platform. More Possibilities.
                </p>

                <h3 className="mt-3 text-xl font-bold text-white sm:text-2xl">
                  Build a more organized fitness business with GymOS.
                </h3>
              </div>

              <a
                href="/register"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white transition-all hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-600/20"
              >
                Get Started
                <ArrowRight size={17} />
              </a>
            </div>
          </div>

        </div>
      </section>

           {/* Premium Pricing Section */}
      <section
        id="pricing"
        className="relative overflow-hidden border-t border-white/[0.07] px-5 py-24 sm:px-8 lg:py-28"
      >
        <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/[0.07] blur-[120px]" />

        <div className="relative mx-auto max-w-7xl">

          {/* Heading */}
          <div className="mx-auto max-w-2xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/[0.07] px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
              <Zap size={14} />
              Flexible Plans
            </div>

            <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              The Right Tools for
              <br />
              <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Your Next Stage of Growth.
              </span>
            </h2>

            <p className="mt-5 text-sm leading-7 text-gray-400 sm:text-base">
              Every gym operates differently. GymOS is designed to support
              fitness businesses of different sizes, with a flexible platform
              that can grow alongside your operations.
            </p>
          </div>

          {/* Pricing Value Cards */}
          <div className="mt-16 grid gap-6 lg:grid-cols-3">

            {/* Card 1 */}
            <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#172131] to-[#0E141E] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10 text-blue-400">
                <Dumbbell size={23} />
              </div>

              <h3 className="mt-7 text-xl font-bold text-white">
                Independent Gyms
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-400">
                Bring your everyday gym operations together with tools for
                members, memberships, payments, and attendance.
              </p>

              <div className="mt-7 space-y-3 border-t border-white/[0.07] pt-6">
                {[
                  "Member management",
                  "Membership tracking",
                  "Payment management",
                  "Attendance monitoring",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm text-gray-300"
                  >
                    <CheckCircle2 size={16} className="shrink-0 text-blue-400" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2 */}
            <div className="relative rounded-3xl border border-blue-500/40 bg-gradient-to-br from-[#192943] via-[#111D30] to-[#0D1420] p-8 shadow-2xl shadow-blue-950/20 transition-all duration-300 hover:-translate-y-2 hover:border-blue-400/60">
              <div className="absolute right-6 top-6 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-300">
                Advanced Operations
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/30 bg-blue-500/15 text-blue-300">
                <BarChart3 size={23} />
              </div>

              <h3 className="mt-7 text-xl font-bold text-white">
                Growing Fitness Businesses
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-400">
                Get deeper operational visibility with tools for trainers,
                customer relationships, financial tracking, and analytics.
              </p>

              <div className="mt-7 space-y-3 border-t border-white/[0.07] pt-6">
                {[
                  "Everything for daily operations",
                  "Trainer and CRM management",
                  "Revenue and expense analytics",
                  "Business performance insights",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm text-gray-300"
                  >
                    <CheckCircle2 size={16} className="shrink-0 text-blue-400" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3 */}
            <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#172131] to-[#0E141E] p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/30">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-500/10 text-cyan-400">
                <Activity size={23} />
              </div>

              <h3 className="mt-7 text-xl font-bold text-white">
                Multi-Location Businesses
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-400">
                Build toward a more connected fitness operation with
                customizable modules and a scalable management approach.
              </p>

              <div className="mt-7 space-y-3 border-t border-white/[0.07] pt-6">
                {[
                  "Flexible platform architecture",
                  "Customizable management modules",
                  "Scalable business workflows",
                  "Centralized operational visibility",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 text-sm text-gray-300"
                  >
                    <CheckCircle2 size={16} className="shrink-0 text-cyan-400" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* CTA */}
          <div className="mt-10 rounded-3xl border border-white/[0.08] bg-[#111925] p-8 text-center sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">
              Ready to Get Started?
            </p>

            <h3 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
              Let's build a smarter gym business.
            </h3>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-400">
              Create your GymOS account and explore a more organized way to
              manage your fitness business.
            </p>

            <a
              href="/register"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 text-sm font-bold text-white transition-all hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-600/20"
            >
              Create Your Account
              <ArrowRight size={17} />
            </a>
          </div>

        </div>
      </section>

            {/* Premium Footer */}
      <footer className="relative overflow-hidden border-t border-white/[0.08] bg-[#070A10]">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-600/[0.07] blur-[110px]" />

        <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-16">
          <div className="grid gap-12 border-b border-white/[0.07] pb-12 sm:grid-cols-2 lg:grid-cols-4">

            {/* Brand */}
            <div className="lg:col-span-2">
              <a href="/" className="inline-flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-400/20 bg-gradient-to-br from-blue-500/20 to-blue-700/10 text-blue-400">
                  <Dumbbell size={23} />
                </div>

                <div>
                  <span className="block text-xl font-extrabold tracking-tight text-white">
                    Gym<span className="text-blue-400">OS</span>
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                    Gym Management Suite
                  </span>
                </div>
              </a>

              <p className="mt-6 max-w-sm text-sm leading-7 text-gray-400">
                One connected platform to manage your gym operations,
                memberships, finances, and business growth.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-blue-500/15 bg-blue-500/[0.06] px-3 py-2 text-xs font-medium text-blue-300">
                <ShieldCheck size={14} />
                Built for smarter gym management
              </div>
            </div>

            {/* Platform Links */}
            <div>
              <h3 className="text-sm font-bold text-white">
                Platform
              </h3>

              <div className="mt-6 space-y-4">
                <a href="#features" className="block text-sm text-gray-400 transition hover:text-blue-400">
                  Features
                </a>
                <a href="#benefits" className="block text-sm text-gray-400 transition hover:text-blue-400">
                  Benefits
                </a>
                <a href="#pricing" className="block text-sm text-gray-400 transition hover:text-blue-400">
                  Solutions
                </a>
              </div>
            </div>

            {/* Account Links */}
            <div>
              <h3 className="text-sm font-bold text-white">
                Get Started
              </h3>

              <div className="mt-6 space-y-4">
                <a href="/login" className="block text-sm text-gray-400 transition hover:text-blue-400">
                  Sign In
                </a>
                <a href="/register" className="block text-sm text-gray-400 transition hover:text-blue-400">
                  Create Account
                </a>
              </div>

              <a
                href="/register"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500 hover:shadow-lg hover:shadow-blue-600/20"
              >
                Get Started
                <ArrowRight size={16} />
              </a>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col gap-4 pt-7 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © 2026 GymOS. All rights reserved.
            </p>

            <p className="font-medium tracking-wide">
              Run Smarter. Grow Stronger.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
