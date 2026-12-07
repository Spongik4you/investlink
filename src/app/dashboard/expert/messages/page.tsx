import { Suspense } from "react";

import { MessagesPageContent } from "@/components/dashboard/shared/messages/MessagesPageContent";

export default function ExpertMessagesPage() {
  // Suspense: MessagesPageContent citește ?c= din URL (useSearchParams).
  return (
    <Suspense fallback={null}>
      <MessagesPageContent role="expert" />
    </Suspense>
  );
}
