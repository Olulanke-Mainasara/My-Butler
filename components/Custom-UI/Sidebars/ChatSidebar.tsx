"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/Shad-UI/sidebar";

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

import { Link, useTransitionRouter } from "next-view-transitions";
import { MessageCircleDashed, SquarePen, Trash2 } from "lucide-react";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { useChats } from "@/hooks/use-user-info";
import { deleteChat } from "@/lib/data/mutations";
import { supabase } from "@/lib/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/Shad-UI/skeleton";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";

export function ChatSidebar() {
  const customerProfile = useCustomerProfile();
  const userId = customerProfile?.id;
  const { setOpenMobile } = useSidebar();
  const router = useTransitionRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const { data: conversations, isLoading, error } = useChats(userId);

  // Picking a chat (or starting a new one) closes the sidebar. This
  // project's Sidebar is always the overlay sheet, at every screen size,
  // and the sheet follows `openMobile` only: closing with setOpen() did
  // nothing on wide screens.
  const closeSidebar = () => setOpenMobile(false);

  const { mutate: handleChatDelete } = useMutation({
    mutationFn: async (chatId: string) => {
      const { error } = await deleteChat(supabase, chatId, userId);
      if (error) throw error;
      return chatId;
    },

    onSuccess: (chatId) => {
      toast.success("Conversation deleted");
      queryClient.removeQueries({ queryKey: [`chat:${chatId}`] });
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey.includes("chats"),
      });

      // Don't leave anyone on a chat that no longer exists: their next
      // message would "save" into nothing.
      if (pathname === `/butler/${chatId}`) router.replace("/butler");
    },

    onError: () => {
      toast.error("Failed to delete conversation");
    },
  });

  return (
    <Sidebar side="right">
      <SidebarHeader className="flex flex-row items-center justify-between gap-2 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <ButlerMark size={24} />
          <p className="text-lg font-semibold tracking-tight">Butler</p>
        </div>
      </SidebarHeader>

      <div className="px-3 pb-2">
        <Link
          href="/butler"
          onClick={closeSidebar}
          className="flex h-10 w-full items-center gap-2.5 rounded-full border border-lightLine px-4 text-sm font-medium transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-100 active:scale-[0.98] dark:border-darkLine dark:hover:bg-neutral-900"
        >
          <SquarePen className="size-4" />
          New chat
        </Link>
      </div>

      <SidebarContent className="gap-0">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-3" aria-label="Loading conversations">
            {[0.9, 0.7, 0.8, 0.6].map((width, i) => (
              <Skeleton key={i} className="h-8" style={{ width: `${width * 100}%` }} />
            ))}
          </div>
        ) : error ? (
          <p className="p-4 text-sm text-red-600 dark:text-red-400">
            Couldn’t load your conversations.
          </p>
        ) : !conversations || conversations.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
            <MessageCircleDashed className="size-5" />
            Your chats with Butler will show up here.
          </div>
        ) : (
          <SidebarGroup className="gap-0 p-0">
            <SidebarGroupLabel className="px-4 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Recent
            </SidebarGroupLabel>
            <SidebarGroupContent className="px-2 pb-3">
              <SidebarMenu>
                {conversations.map((convo) => (
                  <SidebarMenuItem key={convo.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === `/butler/${convo.id}`}
                    >
                      <Link href={`/butler/${convo.id}`} onClick={closeSidebar}>
                        <span className="truncate text-sm">{convo.title}</span>
                      </Link>
                    </SidebarMenuButton>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <SidebarMenuAction
                          showOnHover
                          className="text-neutral-500 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 />
                          <span className="sr-only">Delete chat</span>
                        </SidebarMenuAction>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-lightBackground dark:bg-darkBackground">
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this conversation?</AlertDialogTitle>
                          <AlertDialogDescription>
                            “{convo.title}” and any photos you shared in it will
                            be permanently deleted. This can’t be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleChatDelete(convo.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
