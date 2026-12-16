"use client";

import { Button } from "@/components/Shad-UI/button";

export function TryAgain() {
  return (
    <Button className="mt-5" onClick={() => location.reload()}>
      Try again
    </Button>
  );
}
