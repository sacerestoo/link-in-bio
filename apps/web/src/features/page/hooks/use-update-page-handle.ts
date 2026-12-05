import type { Handle, PageResponse } from "@foundly/domain/page";
import { api as browserApi } from "@/lib/api-client";
import { toast } from "@foundly/ui/components/toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { pageMutations } from "../mutations";
import { pageQueries } from "../queries";

export const useUpdatePageHandle = (
  currentHandle: Handle,
  onSaved: () => void,
) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation(
    pageMutations.changeHandle(
      currentHandle,
      {
        onSuccess: (updatedHandle) => {
          const page = queryClient.getQueryData<PageResponse>(
            pageQueries.byHandle(currentHandle),
          );
          if (page !== undefined) {
            const updatedPage = { ...page, handle: updatedHandle };
            queryClient.setQueryData(
              pageQueries.byHandle(currentHandle),
              updatedPage,
            );
            queryClient.setQueryData(
              pageQueries.byHandle(updatedHandle),
              updatedPage,
            );
          }
          onSaved();
          void navigate({
            to: "/$handle",
            params: { handle: updatedHandle },
            replace: true,
            resetScroll: false,
          });
        },
        onError: (cause) => {
          toast.add({
            title: "Handle change failed",
            description:
              cause instanceof Error ? cause.message : "Please try again.",
            type: "error",
          });
        },
      },
      browserApi,
    ),
  );
};
