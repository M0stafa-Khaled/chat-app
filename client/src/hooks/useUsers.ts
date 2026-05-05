import api from "@/lib/api";
import type { ApiResponse, IUser } from "@/types";
import { useQuery } from "@tanstack/react-query";

export const useSearchUsers = (q: string) => {
  const { data: users, isLoading } = useQuery({
    queryKey: ["users", q],
    queryFn: async () => {
      const res = await api.get<ApiResponse<IUser[]>>("/users/search", {
        params: { q },
      });
      return res.data;
    },
    enabled: !!q,
  });

  return { users: users?.data, isLoading };
};
