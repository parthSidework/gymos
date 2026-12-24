import "server-only";

import { createClient } from "@/lib/supabase/server";

export type GymRole = "owner" | "admin" | "trainer" | "staff";

export type GymContext = {
  userId: string;
  gymId: string;
  role: GymRole;
};

export type GymAuthResult =
  | { success: true; context: GymContext }
  | { success: false; status: 401 | 403 | 409 | 500; error: string };

export async function getAuthenticatedGymContext(
  allowedRoles: readonly GymRole[] = ["owner", "admin"]
): Promise<GymAuthResult> {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        status: 401,
        error: "Authentication required.",
      };
    }

    const { data: memberships, error: gymError } = await supabase
      .from("gym_users")
      .select("gym_id, role")
      .eq("user_id", user.id);

    if (gymError) {
      console.error("Gym membership verification failed:", gymError.message);

      return {
        success: false,
        status: 500,
        error: "Unable to verify gym access.",
      };
    }

    if (!memberships || memberships.length === 0) {
      return {
        success: false,
        status: 403,
        error: "No gym membership found.",
      };
    }

    if (memberships.length > 1) {
      return {
        success: false,
        status: 409,
        error: "Multiple gym memberships require gym selection.",
      };
    }

    const membership = memberships[0];

    if (!allowedRoles.includes(membership.role as GymRole)) {
      return {
        success: false,
        status: 403,
        error: "You do not have permission to use this AI feature.",
      };
    }

    return {
      success: true,
      context: {
        userId: user.id,
        gymId: membership.gym_id,
        role: membership.role as GymRole,
      },
    };
  } catch (error) {
    console.error(
      "Gym authentication exception:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return {
      success: false,
      status: 500,
      error: "Unable to verify authentication and gym access.",
    };
  }
}