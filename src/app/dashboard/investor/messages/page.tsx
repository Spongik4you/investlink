import { Suspense } from "react";

import { MessagesPageContent } from "@/components/dashboard/shared/messages/MessagesPageContent";

export default function InvestorMessagesPage() {
  // Suspense: MessagesPageContent citește ?c= din URL (useSearchParams).
  return (
    <Suspense fallback={null}>
      <MessagesPageContent role="investor" />
    </Suspense>
  );
}
