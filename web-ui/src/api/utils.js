export const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

// Debug logging for API URL
if (!apiBaseUrl) {
  console.error(`
  API Base URL not set. Please check your environment variables:
    - VITE_API_BASE_URL: ${import.meta.env.VITE_API_BASE_URL} \n`
  );
}

export const authFetch = async ({
  url,
  method = "GET",
  body = {},
  signal,
  keepalive = false
}) => {
  let result, error;

  try {
    // const { authToken } = useAuth();
    const authToken = JSON.parse(localStorage.getItem('authToken'));

    if (!authToken) {
      throw new Error("No authentication token available");
    }

    const bodyPayload = JSON.stringify({
      ...body,
    });

    const response = await fetch(url, {
      ...(method !== "GET" ? { body: bodyPayload } : {}),
      headers: {
        authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      method,
      signal,
      keepalive
    });

    let data;
    if (response.status !== 204) {
      data = await response.json();
    }

    if (response.ok) {
      result = data || "SUCCESS";
    } else {
      // API Errors
      error = data || "ERROR";
    }
  } catch (err) {
    // Other Errors
    error = err;
    console.error("Auth fetch error:", err);
  }

  return { result, error };
};

export const unauthFetch = async ({ url, method = "GET", body, signal }) => {
  let result, error;

  try {
    const response = await fetch(url, {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method,
      signal,
    });

    let data;
    if (response.status !== 204) {
      data = await response.json();
    }

    if (response.ok) {
      result = data || "SUCCESS";
    } else {
      // API Errors
      error = data || "ERROR";
    }
  } catch (err) {
    // Other Errors
    error = err;
  }

  if (error) console.error(error);

  return { result, error };
};

export const generatePresignedPost = ({ assetType, contentType }) =>
  authFetch({
    method: "POST",
    url: `${apiBaseUrl}/channel/assets/imagePresignedPost/create`,
    body: { assetType, contentType },
  });
