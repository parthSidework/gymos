import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for GymOS gym management platform.",
};

const sections = [
  {
    title: "1. Introduction",
    content: (
      <>
        <p>
          GymOS is a gym management software platform operated from India.
          This Privacy Policy explains how GymOS collects, uses, stores,
          and protects information when you use our website and services.
        </p>
        <p>
          By using GymOS, you acknowledge this policy. If you use GymOS
          through a gym or fitness centre, that gym may also have its own
          privacy policy governing your information.
        </p>
      </>
    ),
  },
  {
    title: "2. Information We Collect",
    content: (
      <>
        <p>Depending on how you use GymOS, we may process:</p>
        <ul>
          <li>
            Account information, including names, email addresses, and
            authentication details.
          </li>
          <li>
            Gym information, including business name, contact information,
            staff accounts, and configuration settings.
          </li>
          <li>
            Member information, including names, phone numbers, email
            addresses, membership details, and membership status.
          </li>
          <li>
            Attendance records, including check-in and check-out information.
          </li>
          <li>
            Payment and financial records, including payment amounts,
            transaction references, payment status, and receipts.
          </li>
          <li>
            Trainer, staff, and lead-management information.
          </li>
          <li>
            WhatsApp communication information when WhatsApp integrations
            are enabled.
          </li>
          <li>
            Technical information such as browser details, device information,
            IP address, and application logs.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: "3. How We Use Information",
    content: (
      <>
        <p>Information may be used to:</p>
        <ul>
          <li>Provide and maintain GymOS services.</li>
          <li>Manage gym members, memberships, and attendance.</li>
          <li>Maintain payment records and business reports.</li>
          <li>Provide customer support and troubleshoot problems.</li>
          <li>Protect accounts and prevent unauthorized access.</li>
          <li>Operate optional AI-powered features.</li>
          <li>Provide communication and notification features.</li>
          <li>Meet applicable legal and regulatory obligations.</li>
        </ul>
      </>
    ),
  },
  {
    title: "4. Gym Operators and Member Information",
    content: (
      <>
        <p>
          Gym operators using GymOS are responsible for ensuring that they
          have an appropriate legal basis and provide required privacy
          notices before entering or processing their members' information.
        </p>
        <p>
          GymOS processes gym and member information to provide the services
          requested by the gym operator. Gym operators are responsible for
          their decisions regarding the use of member information and
          access permissions granted to their staff.
        </p>
      </>
    ),
  },
  {
    title: "5. WhatsApp Communications",
    content: (
      <>
        <p>
          If a gym enables WhatsApp integration, relevant phone numbers,
          message information, and delivery metadata may be processed to
          provide inbound communication, notifications, and related features.
        </p>
        <p>
          WhatsApp services are provided through Meta Platforms. Their
          processing of information is also subject to Meta's applicable
          privacy policies and terms.
        </p>
        <p>
          Gym operators are responsible for obtaining appropriate consent
          before sending communications where consent is required.
        </p>
      </>
    ),
  },
  {
    title: "6. Artificial Intelligence Features",
    content: (
      <>
        <p>
          GymOS may provide optional AI-powered business insights,
          recommendations, and automation features.
        </p>
        <p>
          When these features are used, relevant business information,
          prompts, and contextual data may be processed by third-party
          AI service providers to generate responses.
        </p>
        <p>
          AI-generated information may be inaccurate and should be reviewed
          before being used to make important business decisions.
        </p>
      </>
    ),
  },
  {
    title: "7. Third-Party Services",
    content: (
      <>
        <p>
          GymOS may rely on third-party providers to operate its services,
          including:
        </p>
        <ul>
          <li>Supabase for database and authentication services.</li>
          <li>Vercel for application hosting and deployment.</li>
          <li>Meta for WhatsApp Business Platform services.</li>
          <li>Google for AI-powered features where enabled.</li>
          <li>
            Payment service providers where payment integrations are enabled.
          </li>
        </ul>
        <p>
          These providers process information according to their applicable
          terms, privacy policies, and service arrangements.
        </p>
      </>
    ),
  },
  {
    title: "8. Data Storage and Security",
    content: (
      <>
        <p>
          GymOS uses technical and organizational measures intended to
          protect information against unauthorized access, alteration,
          disclosure, and destruction.
        </p>
        <p>
          These measures may include access controls, authentication,
          database security policies, and encrypted connections.
          However, no internet-based service can guarantee absolute security.
        </p>
      </>
    ),
  },
  {
    title: "9. Data Retention",
    content: (
      <p>
        Information is retained for as long as reasonably necessary to
        provide GymOS services, maintain business records, resolve disputes,
        enforce agreements, and comply with applicable legal obligations.
        Retention periods may vary depending on the type of information
        and the instructions of the gym operator.
      </p>
    ),
  },
  {
    title: "10. Your Privacy Rights",
    content: (
      <>
        <p>
          Depending on applicable law, individuals may have rights to
          request access to, correction of, or deletion of their personal
          information, and may have other applicable privacy rights.
        </p>
        <p>
          If your information was entered into GymOS by a gym, you may
          contact that gym to exercise rights relating to its use of
          your information. You may also contact GymOS for assistance.
        </p>
        <p>
          Privacy requests can be sent to businessparthh06@gmail.com.
        </p>
      </>
    ),
  },
  {
    title: "11. Children's Information",
    content: (
      <p>
        GymOS is a business platform and is not designed to be used directly
        by children. Gym operators must ensure that the collection and
        processing of information relating to minors complies with
        applicable laws and consent requirements.
      </p>
    ),
  },
  {
    title: "12. Changes to This Policy",
    content: (
      <p>
        We may update this Privacy Policy as GymOS services and legal
        requirements evolve. Updated versions will be published on this
        page with a revised effective date.
      </p>
    ),
  },
  {
    title: "13. Contact Us",
    content: (
      <>
        <p>
          For privacy questions, data requests, or concerns about this
          Privacy Policy, contact:
        </p>
        <p>
          <strong>GymOS</strong>
          <br />
          India
          <br />
          Email: businessparthh06@gmail.com
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#090d16] px-5 py-16 text-slate-200">
      <article className="mx-auto max-w-4xl">
        <a
          href="/"
          className="mb-10 inline-block text-sm text-blue-400 hover:text-blue-300"
        >
          ← Back to GymOS
        </a>

        <header className="mb-12 border-b border-slate-800 pb-8">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-blue-400">
            GymOS Legal
          </p>
          <h1 className="mb-4 text-4xl font-bold text-white">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-400">
            Effective date: December 25, 2026
          </p>
          <p className="mt-5 leading-7 text-slate-300">
            Your privacy matters to us. This policy explains how GymOS
            handles information when you use our gym management platform.
          </p>
        </header>

        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="mb-4 text-xl font-semibold text-white">
                {section.title}
              </h2>
              <div className="space-y-3 text-sm leading-7 text-slate-300 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
                {section.content}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-16 border-t border-slate-800 pt-6 text-center text-sm text-slate-500">
          © 2026 GymOS. All rights reserved.
        </footer>
      </article>
    </main>
  );
}