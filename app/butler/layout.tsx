"use client";

import React from "react";
import { ChatSidebar } from "@/components/Custom-UI/Sidebars/ChatSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/Shad-UI/sidebar";
import { PanelRight } from "lucide-react";
import { useCustomerProfile } from "@/components/Providers/UserProvider";

export default function ButlerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const customerProfile = useCustomerProfile();
  return (
    <SidebarProvider>
      {customerProfile && <ChatSidebar />}
      {/* A div, not <main>: the root layout already provides the page's main. */}
      <div className="flex h-screen w-full">
        {children}
        {customerProfile && (
          <SidebarTrigger
            aria-label="Your chats"
            className="absolute top-3.5 right-3 z-50 inline-flex size-9 items-center justify-center rounded-full bg-lightBackground transition-[background-color,transform,scale] duration-150 ease-out hover:bg-neutral-200/70 active:scale-[0.94] md:right-4 dark:bg-darkBackground dark:hover:bg-neutral-900"
          >
            <PanelRight className="size-5" />
          </SidebarTrigger>
        )}
      </div>
    </SidebarProvider>
  );
}
