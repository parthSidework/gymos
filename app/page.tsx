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
      <nav className="flex items-center justify-between border-b border-white/10 px-8 py-5">
        <div className="flex items-center gap-2 text-2xl font-bold">
          <Dumbbell className="text-blue-500" />
          Gym<span className="text-blue-500">OS</span>
        </div>

        <div className="hidden gap-8 text-sm text-gray-400 md:flex">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#benefits" className="hover:text-white">Benefits</a>
          <a href="#pricing" className="hover:text-white">Pricing</a>
        </div>

        <a
          href="/login"
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500"
        >
          Get Started
        </a>
      </nav>

      <section className="mx-auto grid max-w-7xl items-center gap-16 px-8 py-28 md:grid-cols-2">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
            <Zap size={16} />
            The Future of Gym Management
          </div>

          <h1 className="text-5xl font-bold leading-tight md:text-7xl">
            Run Your Gym.
            <br />
            <span className="text-blue-500">Smarter.</span>
            <br />
            Stronger.
          </h1>

          <p className="mt-7 max-w-lg text-lg leading-8 text-gray-400">
            One powerful platform to manage members, track payments,
            monitor attendance and grow your fitness business.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="/register"
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500"
            >
              Start Growing <ArrowRight size={18} />
            </a>

            <a
              href="#features"
              className="rounded-lg border border-white/15 px-6 py-3 font-semibold hover:bg-white/5"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 text-sm text-gray-400">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-blue-500" />
              All-in-one platform
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-blue-500" />
              Secure management
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#151922] p-6 shadow-2xl shadow-blue-950/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Gym Overview</p>
              <h2 className="mt-1 text-2xl font-bold">Dashboard Preview</h2>
            </div>
            <Activity className="text-blue-500" size={28} />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {[
              ["Total Members", "1,248"],
              ["Monthly Revenue", "₹2.4L"],
              ["Today's Attendance", "186"],
              ["Pending Payments", "₹18,500"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/5 bg-[#090B10] p-5">
                <p className="text-sm text-gray-400">{label}</p>
                <h3 className="mt-3 text-2xl font-bold">{value}</h3>
                <p className="mt-2 text-xs text-blue-400">Sample data</p>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-white/5 bg-[#090B10] p-5">
            <p className="text-sm text-gray-400">Business Intelligence</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-3">
                <Zap className="text-blue-400" />
              </div>
              <div>
                <p className="font-semibold">AI Insights</p>
                <p className="text-sm text-gray-400">
                  Smart gym management starts here.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-white/10 px-8 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="font-semibold uppercase tracking-widest text-blue-500">
              Powerful Features
            </p>
            <h2 className="mt-4 text-4xl font-bold">
              Everything Your Gym Needs
            </h2>
            <p className="mt-4 text-gray-400">
              Manage your entire fitness business from one platform.
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-white/10 bg-[#151922] p-7 transition hover:-translate-y-1 hover:border-blue-500/50"
                >
                  <Icon className="text-blue-500" size={32} />
                  <h3 className="mt-6 text-xl font-bold">{feature.title}</h3>
                  <p className="mt-3 leading-7 text-gray-400">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="benefits" className="px-8 py-20 text-center">
        <h2 className="text-4xl font-bold">
          Your Gym. <span className="text-blue-500">Your Growth.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-400">
          From independent fitness studios to multi-branch gym chains,
          GymOS brings your entire business together.
        </p>
      </section>

      <section id="pricing" className="border-t border-white/10 px-8 py-20 text-center">
        <p className="font-semibold uppercase tracking-widest text-blue-500">
          Simple Pricing
        </p>
        <h2 className="mt-4 text-4xl font-bold">
          Plans That Grow With Your Gym
        </h2>
        <p className="mt-5 text-gray-400">
          Flexible subscription plans for gyms of every size.
        </p>
      </section>

      <footer className="border-t border-white/10 px-8 py-8 text-center text-sm text-gray-500">
        © 2026 GymOS. Run Smarter. Grow Stronger.
      </footer>
    </main>
  );
}