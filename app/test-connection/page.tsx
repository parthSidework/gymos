
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Page() {
  const [status, setStatus] = useState("Testing connection...");

  useEffect(() => {
    const testConnection = async () => {
      try {
        const supabase = createClient();

        const { error } = await supabase
          .from("members")
          .select("id")
          .limit(1);

        if (error) {
          setStatus("Supabase error: " + error.message);
          return;
        }

        setStatus("Supabase connected successfully!");
      } catch (err) {
        setStatus(
          "Connection failed: " +
            (err instanceof Error ? err.message : String(err))
        );
      }
    };

    testConnection();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090B10] text-white">
      <div className="rounded-2xl border border-white/10 bg-[#151922] p-10 text-center">
        <h1 className="text-2xl font-bold">
          GymOS Database Test
        </h1>
        <p className="mt-5 text-blue-400">{status}</p>
      </div>
    </main>
  );
}
