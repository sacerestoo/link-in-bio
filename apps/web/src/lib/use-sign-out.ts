import { authClient } from "@/lib/auth-client";
import { toast } from "@foundly/ui/components/toast";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
export const useSignOut = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  return () => {
    void handleSignOut(queryClient, () => router.invalidate());
  };
};
async function handleSignOut(
  queryClient: QueryClient,
  onRefresh: () => Promise<void>,
): Promise<void> {
  try {
    const result = await authClient.signOut();
    if (result.error) throw new Error("Sign out failed");
    queryClient.clear();
    await onRefresh();
  } catch {
    toast.add({
      title: "Log out failed",
      description: "Please try again.",
      type: "error",
    });
  }
}
