import Link from "next/link";

export default function DataDeletionPage() {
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
            Data Deletion Instructions
          </h1>

          <p className="mt-4 text-sm text-slate-400">
            Effective date: December 25, 2026
          </p>

          <p className="mt-6 leading-7 text-slate-300">
            This page explains how users can request deletion of personal
            information associated with GymOS.
          </p>
        </header>

        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              1. Requesting Data Deletion
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              To request deletion of your GymOS account or personal
              information, email us at{" "}
              <a
                href="mailto:businessparthh06@gmail.com?subject=GymOS%20Data%20Deletion%20Request"
                className="text-blue-400 underline hover:text-blue-300"
              >
                businessparthh06@gmail.com
              </a>{" "}
              using the subject line "GymOS Data Deletion Request".
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              2. Information to Include
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              Include the email address associated with your GymOS account
              and enough information for us to identify the relevant account.
              Do not send passwords, payment card details, or other sensitive
              credentials by email. We may request reasonable verification
              before processing a deletion request.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              3. What Happens After a Request
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              We will review the request, verify the requester where
              necessary, and explain any additional information required.
              Where deletion is appropriate and legally permitted, we will
              take steps to delete or anonymize the relevant information
              from active systems.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              4. Gym Member Information
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              If your information was entered into GymOS by a gym, contact
              that gym first to request deletion. The gym may control the
              information it submits and may need to authorize or process
              the request. You may also contact GymOS if you need help
              identifying the appropriate process.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              5. Retention and Legal Requirements
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              Some information may need to be retained where required or
              permitted by applicable law, for legitimate security purposes,
              to resolve disputes, or to maintain required business and
              financial records. Where information must be retained, we
              will handle it in accordance with applicable requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              6. Third-Party Services
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              Certain information may be processed by service providers
              supporting GymOS. Where applicable, deletion requests will
              be handled in accordance with our arrangements with those
              providers and their applicable policies.
            </p>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold text-white">
              7. Contact
            </h2>
            <p className="text-sm leading-7 text-slate-300">
              For questions or assistance with a data deletion request,
              contact GymOS at{" "}
              <a
                href="mailto:businessparthh06@gmail.com"
                className="text-blue-400 underline hover:text-blue-300"
              >
                businessparthh06@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="mt-12 border-t border-white/10 pt-8 text-sm text-slate-500">
          © 2026 GymOS. All rights reserved.
        </footer>
      </div>
    </main>
  );
}