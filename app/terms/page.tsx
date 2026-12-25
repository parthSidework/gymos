import Link from "next/link";

const sections = [
  {
    title: "1. Acceptance of Terms",
    content: (
      <p>
        By accessing or using GymOS, you agree to these Terms of Service. If
        you do not agree, do not use the platform. If you use GymOS on behalf
        of a gym or business, you confirm that you are authorized to accept
        these terms on its behalf.
      </p>
    ),
  },
  {
    title: "2. About GymOS",
    content: (
      <p>
        GymOS is a gym management platform designed to help gyms manage
        members, memberships, attendance, payments, trainers, leads, analytics,
        and business communications. Features may vary depending on the
        subscription plan and availability.
      </p>
    ),
  },
  {
    title: "3. Account Registration and Security",
    content: (
      <ul>
        <li>You must provide accurate and up-to-date account information.</li>
        <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
        <li>You are responsible for activity performed through your account.</li>
        <li>You must notify us if you suspect unauthorized access to your account.</li>
        <li>You must not share access in a way that violates your subscription or assigned permissions.</li>
      </ul>
    ),
  },
  {
    title: "4. Gym and Member Data",
    content: (
      <p>
        Gym operators are responsible for ensuring that they have the
        appropriate rights, permissions, notices, and lawful basis to enter
        and process information about their members, employees, trainers, and
        leads. You must ensure that the information you submit to GymOS is
        accurate and that its use complies with applicable laws.
      </p>
    ),
  },
  {
    title: "5. Acceptable Use",
    content: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Use GymOS for unlawful, fraudulent, or misleading activities.</li>
          <li>Attempt to access another gym's data or accounts without authorization.</li>
          <li>Interfere with the security, availability, or operation of the platform.</li>
          <li>Upload malicious code or attempt to exploit platform vulnerabilities.</li>
          <li>Use the platform to send unsolicited or unlawful communications.</li>
          <li>Reverse engineer or misuse the platform except where applicable law permits it.</li>
        </ul>
      </>
    ),
  },
  {
    title: "6. Subscriptions and Payments",
    content: (
      <p>
        GymOS may offer free trials and paid subscription plans. Pricing,
        billing intervals, included features, usage limits, and applicable
        taxes will be displayed before purchase. Paid features may require
        successful payment. Subscription renewals, cancellations, refunds,
        and billing changes will be governed by the terms presented during
        the relevant purchase process and applicable law.
      </p>
    ),
  },
  {
    title: "7. Third-Party Services",
    content: (
      <p>
        GymOS may integrate with third-party services such as hosting
        providers, database providers, messaging platforms, AI providers,
        and payment processors. Your use of those services may also be
        subject to their own terms and policies. GymOS is not responsible
        for independent third-party services outside its control.
      </p>
    ),
  },
  {
    title: "8. WhatsApp and Communications",
    content: (
      <p>
        Where WhatsApp or other communication features are available, gym
        operators are responsible for obtaining required consent and
        complying with applicable messaging rules and platform policies.
        You must not use these features for spam, harassment, or unlawful
        communications. Message delivery may depend on third-party
        platforms and is not guaranteed.
      </p>
    ),
  },
  {
    title: "9. AI-Powered Features",
    content: (
      <p>
        GymOS may provide AI-powered summaries, suggestions, and automation
        features. AI-generated information may be incomplete or inaccurate
        and should be reviewed before being relied upon. AI outputs do not
        replace professional, financial, legal, or business judgment.
      </p>
    ),
  },
  {
    title: "10. Availability and Changes",
    content: (
      <p>
        We may update, modify, suspend, or discontinue parts of GymOS to
        maintain or improve the service, address security issues, or comply
        with legal requirements. We aim to keep the platform available but
        do not guarantee uninterrupted or error-free operation.
      </p>
    ),
  },
  {
    title: "11. Data and Privacy",
    content: (
      <p>
        Your use of GymOS is also subject to our Privacy Policy, which
        explains how information is collected, used, and handled. Gym
        operators remain responsible for their own handling of member and
        staff information.
      </p>
    ),
  },
  {
    title: "12. Suspension and Termination",
    content: (
      <p>
        We may restrict or suspend access where reasonably necessary to
        protect the platform, investigate suspected misuse, enforce these
        terms, address security risks, or comply with applicable law.
        You may stop using GymOS at any time. Subscription cancellation
        and any applicable data handling will be subject to the relevant
        subscription terms and Privacy Policy.
      </p>
    ),
  },
  {
    title: "13. Disclaimers and Limitation of Liability",
    content: (
      <p>
        To the extent permitted by applicable law, GymOS is provided on an
        as-available basis without guarantees that it will meet every
        business requirement or operate without interruption. To the extent
        permitted by law, GymOS will not be liable for indirect, incidental,
        special, or consequential losses arising from use of the platform.
        Nothing in these terms excludes liability that cannot legally be
        excluded.
      </p>
    ),
  },
  {
    title: "14. Changes to These Terms",
    content: (
      <p>
        We may update these Terms of Service from time to time. Updated
        terms will be published on this page with a revised effective date.
        Continued use of GymOS after changes take effect indicates
        acceptance of the updated terms, where permitted by law.
      </p>
    ),
  },
  {
    title: "15. Governing Law",
    content: (
      <p>
        These terms are intended to be governed by the laws of India,
        subject to applicable legal requirements and the jurisdiction of
        competent courts.
      </p>
    ),
  },
  {
    title: "16. Contact",
    content: (
      <p>
        For questions about these Terms of Service, contact us at{" "}
        <a
          href="mailto:businessparthh06@gmail.com"
          className="text-blue-400 hover:text-blue-300 underline"
        >
          businessparthh06@gmail.com
        </a>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#090d16] text-slate-200">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <Link
          href="/"
          className="mb-10 inline-flex text-sm text-blue-400 transition hover:text-blue-300"
        >
          ← Back to GymOS
        </Link>

        <header className="mb-12">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-blue-400">
            GymOS
          </p>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Terms of Service
          </h1>

          <p className="mt-4 text-sm text-slate-400">
            Effective date: December 25, 2026
          </p>

          <p className="mt-6 leading-7 text-slate-300">
            These Terms of Service explain the rules and conditions that apply
            when you access or use the GymOS platform.
          </p>
        </header>

        <div className="space-y-10">
          {sections.map((section) => (
            <section
              key={section.title}
              className="border-b border-white/10 pb-8 last:border-0"
            >
              <h2 className="mb-4 text-xl font-semibold text-white">
                {section.title}
              </h2>

              <div className="space-y-3 text-sm leading-7 text-slate-300 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
                {section.content}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-12 border-t border-white/10 pt-8 text-sm text-slate-500">
          © 2026 GymOS. All rights reserved.
        </footer>
      </div>
    </main>
  );
}