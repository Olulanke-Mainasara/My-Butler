"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useQuery } from "@supabase-cache-helpers/postgrest-react-query";
import { toast } from "sonner";
import { useAuth } from "@/components/Providers/AllProviders";
import { ProfilePictureUpload } from "@/components/Custom-UI/Cards/ProfilePictureUpload";
import { AppearanceForm } from "@/components/Custom-UI/Account/AppearanceForm";
import { Button } from "@/components/Shad-UI/button";
import { Input } from "@/components/Shad-UI/input";
import { Label } from "@/components/Shad-UI/label";
import { PageHeader } from "@/components/Custom-UI/Dashboard/kit";
import { getAdminProfile } from "@/lib/data/fetches";
import { removeAvatar } from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";
import { invalidateTable } from "@/lib/utils";

function SettingsBlock({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 rounded-2xl border bg-lightSurface p-5 md:p-8 xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12 dark:bg-darkSurface">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <p className="text-neutral-500">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The admin's own name and picture, shown in the dashboard's sidebar. */
export default function AdminSettingsPage() {
  const user = useAuth();
  const queryClient = useQueryClient();
  const { data: admin } = useQuery(getAdminProfile(user?.id ?? ""), { enabled: !!user?.id });

  const [name, setName] = useState<string | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const currentName = name ?? admin?.full_name ?? "";

  const save = useMutation({
    mutationFn: async () => {
      if (!admin) throw new Error("Not loaded yet.");
      const { error } = await supabase
        .from("admins")
        .update({
          full_name: currentName.trim() || null,
          email: admin.email ?? user?.email ?? null,
          ...(picture ? { profile_picture: picture } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", admin.id);
      if (error) throw error;
      // The old picture's file isn't used anywhere once the new one is saved.
      if (picture && admin.profile_picture && admin.profile_picture !== picture) {
        void removeAvatar(supabase, admin.profile_picture);
      }
    },
    onSuccess: () => {
      invalidateTable(queryClient, "admins");
      setName(null);
      setPicture(null);
      toast.success("Saved.");
    },
    onError: () => toast.error("That didn't save. Try again."),
  });

  const dirty = (name !== null && name.trim() !== (admin?.full_name ?? "")) || picture !== null;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings." aside="How you show up in the dashboard." />

      <SettingsBlock title="Your profile" description="Your name and picture appear in the sidebar.">
        {admin ? (
          <form
            className="max-w-xl space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <ProfilePictureUpload
              key={admin.profile_picture ?? "none"}
              userId={admin.id}
              currentImageUrl={admin.profile_picture ?? ""}
              onUpload={setPicture}
            />
            <div className="space-y-2">
              <Label htmlFor="admin-name">Name</Label>
              <Input
                id="admin-name"
                value={currentName}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input id="admin-email" value={admin.email ?? user?.email ?? ""} disabled />
              <p className="text-sm text-neutral-500">The email you sign in with.</p>
            </div>
            <Button type="submit" className="h-11 rounded-full px-8" disabled={!dirty || save.isPending}>
              {save.isPending ? "Saving" : "Save changes"}
            </Button>
          </form>
        ) : (
          <div className="h-64 animate-pulse rounded-xl bg-neutral-200/70 dark:bg-neutral-900" />
        )}
      </SettingsBlock>

      <SettingsBlock title="Appearance" description="Light, dark, or follow your device.">
        <AppearanceForm />
      </SettingsBlock>
    </div>
  );
}
