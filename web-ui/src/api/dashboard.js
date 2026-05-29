import { apiBaseUrl, authFetch } from "./utils";

export const getDashboardContent = async () => {
  return await authFetch({
    url: `${apiBaseUrl}/dashboard-content`,
    method: "GET",
  });
}