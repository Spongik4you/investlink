import { Suspense } from "react";

import { MessagesPageContent } from "@/components/dashboard/shared/messages/MessagesPageContent";

export default function StartupMessagesPage() {
  // Suspense: MessagesPageContent citește ?c= din URL (useSearchParams).
  return (
    <Suspense fallback={null}>
      <MessagesPageContent role="startup" />
    </Suspense>
  );
}
