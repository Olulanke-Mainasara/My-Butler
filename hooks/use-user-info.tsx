"use client";

import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import {
  getCustomerProfile,
  getBrandProfile,
  getCartItems,
  getNotifications,
  getBookmarks,
  getChats,
  getIsAdmin,
} from "@/lib/data/fetches";
import { User } from "@supabase/supabase-js";
import React, { useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { CustomerProfile } from "@/types/system-types/CustomerProfile";
import { BrandProfile } from "@/types/system-types/BrandProfile";
import { CartItem } from "@/types/system-types/CartItem";
import { Notification } from "@/types/system-types/Notification";
import { Bookmark } from "@/types/system-types/Bookmark";
import { useQueryClient } from "@tanstack/react-query";
import { ROLE_CUSTOMER, ROLE_BRAND, getUserRole } from "@/lib/auth/roles";
import { invalidateTable, newId } from "@/lib/utils";

// Keeps the user's notifications live. Catalog data (products, events, ...)
// is deliberately not live: it refetches when the tab regains focus instead
// (see ReactQueryClientProvider).
function useUserRealtime(userId: string | undefined, isBrand: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    // Keyed on the user id, not the user object: auth-js hands over a new
    // object on every tab focus and token refresh, which tore this channel
    // down and rebuilt it each time.
    //
    // The name is unique per subscription because supabase.channel() returns
    // any existing channel with the same name, and removeChannel() is async:
    // re-subscribing under the old name right after a cleanup picked up the
    // channel that was still leaving, so the new subscription never joined
    // and notifications silently stopped updating.
    const channel = supabase
      .channel(`notifications:${userId}:${newId()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          // Only this user's rows, instead of refetching on everyone's
          // changes. (Supabase can't filter DELETE events, so those still
          // arrive unfiltered.) Brands' notifications carry brand_id.
          filter: `${isBrand ? "brand_id" : "user_id"}=eq.${userId}`,
        },
        () => invalidateTable(queryClient, "notifications"),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, isBrand, queryClient]);
}

function useCustomerProfile(user: User | null) {
  const query = useQuery(getCustomerProfile(user?.id || ""), {
    enabled: getUserRole(user) === ROLE_CUSTOMER,
  });

  return {
    ...query,
    data: query.data ? { ...query.data, role_id: ROLE_CUSTOMER } : query.data,
  };
}

function useBrandProfile(user: User | null) {
  const query = useQuery(getBrandProfile(user?.id || ""), {
    enabled: getUserRole(user) === ROLE_BRAND,
  });

  return {
    ...query,
    data: query.data ? { ...query.data, role_id: ROLE_BRAND } : query.data,
  };
}

function useCartItems(user: User | null) {
  return useQuery(getCartItems(user?.id || ""), {
    enabled: !!user,
  });
}

function useNotifications(user: User | null) {
  return useQuery(getNotifications(user?.id || "", getUserRole(user) === ROLE_BRAND), {
    enabled: !!user,
  });
}

function useBookmarks(user: User | null) {
  return useQuery(getBookmarks(user?.id || ""), {
    enabled: !!user,
  });
}

export function useChats(userId?: string) {
  return useQuery(getChats(userId || ""), {
    enabled: !!userId,
  });
}

// Admin status has nothing to do with role_id (customer vs brand) - it's a
// separate `admins` table membership check. Shared here since AppSidebar and
// the admin dashboard layout both need it.
export function useIsAdmin(userId?: string) {
  const { data, ...rest } = useQuery(getIsAdmin(userId || ""), {
    enabled: !!userId,
  });

  return { isAdmin: !!data, ...rest };
}

/**
 * Where the signed-in user's own profile (customer or brand, by role) is up
 * to. Pages show a login prompt only for "signed-out", so a signed-in user
 * no longer sees one flash by while the session and profile load.
 */
export type ProfileStatus =
  | "loading" // session or profile not known yet
  | "signed-out"
  | "ready" // the profile for the user's role has loaded
  | "unavailable"; // signed in, but the profile couldn't be loaded

interface UseUserInfoReturn {
  userSession: User | null;
  /** False until Supabase has reported the initial session, signed in or not. */
  authReady: boolean;
  profileStatus: ProfileStatus;
  customerProfile: CustomerProfile | null | undefined;
  brandProfile: BrandProfile | null | undefined;
  cart: CartItem[] | null | undefined;
  notifications: Notification[] | null | undefined;
  bookmarks: Bookmark[] | null | undefined;
}

export function useUserInfo(): UseUserInfoReturn {
  const [userSession, setUserSession] = React.useState<User | null>(null);
  // userSession is null both before the session is known and when signed
  // out; this tells the two apart so gated UI doesn't flash a login prompt.
  const [authReady, setAuthReady] = React.useState(false);

  useUserRealtime(userSession?.id, getUserRole(userSession) === ROLE_BRAND);

  // Use React Query hooks for all data
  const customerProfileQuery = useCustomerProfile(userSession);
  const brandProfileQuery = useBrandProfile(userSession);
  const customerProfile = customerProfileQuery.data;
  const brandProfile = brandProfileQuery.data;
  const { data: cart } = useCartItems(userSession);
  const { data: notifications } = useNotifications(userSession);
  const { data: bookmarks } = useBookmarks(userSession);

  React.useEffect(() => {
    // Auth state change listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setAuthReady(true);

        if (
          event === "INITIAL_SESSION" ||
          event === "SIGNED_IN" ||
          event === "USER_UPDATED" ||
          event === "TOKEN_REFRESHED"
        ) {
          const nextUser = session?.user ?? null;
          // auth-js re-emits SIGNED_IN with a freshly parsed copy of the same
          // user every time the tab becomes visible (and on token refresh).
          // Keep the existing object when nothing changed, so the whole app
          // doesn't re-render and re-run its effects for nothing.
          setUserSession((previousUser) =>
            previousUser &&
            nextUser &&
            JSON.stringify(previousUser) === JSON.stringify(nextUser)
              ? previousUser
              : nextUser,
          );
        } else if (event === "SIGNED_OUT") {
          setUserSession(null);
        }
      },
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const profileQuery =
    getUserRole(userSession) === ROLE_BRAND
      ? brandProfileQuery
      : customerProfileQuery;
  const profileStatus: ProfileStatus = !authReady
    ? "loading"
    : !userSession
      ? "signed-out"
      : profileQuery.data
        ? "ready"
        : profileQuery.isError
          ? "unavailable"
          : "loading";

  return {
    userSession,
    authReady,
    profileStatus,
    customerProfile,
    brandProfile,
    cart,
    notifications,
    bookmarks,
  };
}
