"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/Shad-UI/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/Shad-UI/alert-dialog";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { useChats } from "@/hooks/use-user-info";
import { deleteChat } from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";

/** Ends every session except this one, e.g. after signing in on a shared computer. */
export function SignOutOtherDevices() {
  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Signed out of your other devices"),
    onError: (error: Error) =>
      toast.error("Couldn't sign out your other devices", { description: error.message }),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="w-full rounded-full md:w-fit" disabled={isPending}>
          <LogOut />
          Sign out other devices
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out of your other devices?</AlertDialogTitle>
          <AlertDialogDescription>
            Every other browser and phone signed in to your account will be signed out. You stay
            signed in here.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => mutate()}>Sign them out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Deletes every Butler conversation, along with the photos sent in them. */
export function ClearChatHistory() {
  const userId = useCustomerProfile()?.id;
  const { data: chats, isLoading } = useChats(userId);
  const queryClient = useQueryClient();
  const count = chats?.length ?? 0;

  const { mutate, isPending } = useMutation({
    mutationFn: async () => {
      const results = await Promise.all(
        (chats ?? []).map((chat) => deleteChat(supabase, chat.id, userId)),
      );
      const failed = results.filter((r) => r.error).length;
      return { deleted: results.length - failed, failed };
    },
    onSuccess: ({ deleted, failed }) => {
      for (const chat of chats ?? []) queryClient.removeQueries({ queryKey: [`chat:${chat.id}`] });
      queryClient.invalidateQueries({
        predicate: (query) => Array.isArray(query.queryKey) && query.queryKey.includes("chats"),
      });
      if (failed) toast.error(`${failed} conversation${failed === 1 ? "" : "s"} couldn't be deleted`);
      if (deleted) toast.success(`Deleted ${deleted} conversation${deleted === 1 ? "" : "s"}`);
    },
    onError: () => toast.error("Couldn't clear your chat history"),
  });

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full rounded-full md:w-fit"
          disabled={isLoading || isPending || count === 0}
        >
          <Trash2 />
          {count === 0 && !isLoading ? "No chats to clear" : "Clear chat history"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete all {count} conversation{count === 1 ? "" : "s"} with Butler?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The chats and any photos you sent in them are deleted for good. This can&apos;t be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep them</AlertDialogCancel>
          <AlertDialogAction onClick={() => mutate()}>Delete all</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
