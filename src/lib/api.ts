
const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://edunova-backend-stn1.onrender.com/api/v1";

const TOKEN_KEY = "edunova_registry_token";
const REFRESH_TOKEN_KEY = "edunova_registry_refresh_token";
const ROLE_KEY = "edunova_registry_role";

const REQUEST_TIMEOUT = 30000;

export const getToken = () => {
  return sessionStorage.getItem(TOKEN_KEY);
};

export const getRefreshToken = () => {
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setSession = (
  accessToken: string,
  role?: string,
  refreshToken?: string
) => {
  sessionStorage.setItem(TOKEN_KEY, accessToken);

  if (refreshToken) {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }

  if (role) {
    sessionStorage.setItem(ROLE_KEY, role);
  }
};

export const clearSession = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
};

export const getRole = () => {
  return sessionStorage.getItem(ROLE_KEY);
};

class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const getFriendlyErrorMessage = (
  status: number,
  backendMessage?: string
): string => {
  switch (status) {
    case 400:
      return backendMessage || "The request could not be processed. Please check your information.";

    case 401:
      return backendMessage || "Your login details are incorrect or your session is no longer valid.";

    case 403:
      return "You don't have permission to perform this action.";

    case 404:
      return "The requested information could not be found.";

    case 408:
      return "The request took too long. Please check your connection and try again.";

    case 409:
      return backendMessage || "This action conflicts with existing information.";

    case 422:
      return backendMessage || "Some information needs attention. Please review your entries.";

    case 429:
      return "Too many requests. Please wait a moment before trying again.";

    case 500:
      return "Something went wrong on our end. Please try again shortly.";

    case 502:
    case 503:
    case 504:
      return "EduNova is temporarily unavailable. Please try again shortly.";

    default:
      return backendMessage || "Something went wrong. Please try again.";
  }
};

const fetchWithTimeout = async (
  url: string,
  options: RequestInit = {}
): Promise<Response> => {
  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT);

  const externalSignal = options.signal;

  const abortFromExternalSignal = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", abortFromExternalSignal);
    }
  }

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new ApiError(
        "This request is taking longer than expected. Please check your internet connection and try again."
      );
    }

    if (externalSignal?.aborted) {
      throw new ApiError("The request was cancelled.");
    }

    if (!navigator.onLine) {
      throw new ApiError(
        "You're currently offline. Please check your internet connection and try again."
      );
    }

    if (error instanceof TypeError) {
      throw new ApiError(
        "We couldn't connect to EduNova. Please check your internet connection and try again."
      );
    }

    throw new ApiError(
      "We couldn't complete your request. Please try again."
    );
  } finally {
    window.clearTimeout(timeoutId);

    externalSignal?.removeEventListener(
      "abort",
      abortFromExternalSignal
    );
  }
};
interface ApiOptions extends RequestInit {
  auth?: boolean;
  loadingKey?: string;
}

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new ApiError("Your session has expired. Please log in again.", 401);
  }

  const response = await fetchWithTimeout(`${BASE_URL}/auth/refresh`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${refreshToken}`,
    },
  });

  let data: any = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.success || !data?.data?.access_token) {
    throw new ApiError(
      getFriendlyErrorMessage(
        response.status,
        data?.message
      ),
      response.status
    );
  }

  const newAccessToken = data.data.access_token;

  setSession(newAccessToken, getRole() ?? undefined, refreshToken);

  return newAccessToken;
};


export const apiFetch = async (
  path: string,
  options: ApiOptions = {}
): Promise<any> => {
  const {
    auth = true,
    headers,
    loadingKey = path,
    ...rest
  } = options;

  // Announce that this request has started
  window.dispatchEvent(
    new CustomEvent("edunova:request-start", {
      detail: { key: loadingKey },
    })
  );

  try {
    const sendRequest = async (token?: string) => {
      const finalHeaders = new Headers(headers);

      if (rest.body && !(rest.body instanceof FormData)) {
        finalHeaders.set("Content-Type", "application/json");
      }

      if (auth && token) {
        finalHeaders.set("Authorization", `Bearer ${token}`);
      }

      return fetchWithTimeout(`${BASE_URL}${path}`, {
        ...rest,
        headers: finalHeaders,
      });
    };

    let response = await sendRequest(getToken() ?? undefined);

    if (response.status === 401 && auth && path !== "/auth/refresh") {
      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
          });
        }

        const newAccessToken = await refreshPromise;

        response = await sendRequest(newAccessToken);

        if (response.status === 401) {
          throw new ApiError(
            "Your session has expired. Please log in again.",
            401
          );
        }
      } catch (error) {
        console.error("SESSION REFRESH FAILED:", error);

        if (error instanceof ApiError && error.status === 401) {
          clearSession();

          if (window.location.pathname !== "/login") {
            window.location.assign("/login");
          }
        }

        throw error;
      }
    }

    let data: any = null;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const message = getFriendlyErrorMessage(
        response.status,
        data?.message || data?.error || data?.msg
      );

      console.error("API ERROR DETAILS:", {
        status: response.status,
        url: response.url,
        response: data,
      });

      throw new ApiError(message, response.status);
    }

    return data;
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.message !== "The request was cancelled."
    ) {
      window.dispatchEvent(
        new CustomEvent("edunova:api-error", {
          detail: {
            message: error.message,
          },
        })
      );
    }

    throw error;
  } finally {
    // Announce that this request has finished,
    // whether it succeeded or failed.
    window.dispatchEvent(
      new CustomEvent("edunova:request-end", {
        detail: { key: loadingKey },
      })
    );
  }
};


export interface RegistryLoginPayload {
  email: string;
  password: string;
}
export const registryLogin = (payload: RegistryLoginPayload) =>
  apiFetch("/registrar/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify(payload),
  });
export const registryLogout = async () => {
  try {
    return await apiFetch("/auth/logout", {
      method: "POST",
    });
  } finally {
    clearSession();
  }
};
  export interface RegistryStaffRecord {
  user_id: string;
  staff_profile_id: string;
  staff_number: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  email: string;
  phone_number: string | null;
  staff_category: string | null;
  job_title: string | null;
  employment_type: string | null;
  faculty: string | null;
  department: string | null;
  admin_unit: string | null;
  office_section: string | null;
  work_location: string | null;
  status: string;
  date_added: string;
}
export const getRegistryStaffStatistics = () =>
  apiFetch("/registrar/staffs/statistics");

export const getRegistryStaff = (params?: {
  page?: number;
  per_page?: number;
  staff_category?: string;
  status?: string;
  search?: string;
}): Promise<{
  success: boolean;
  message: string;
  data: {
    staff: RegistryStaffRecord[];
    pagination: {
      page: number;
      per_page: number;
      total: number;
      pages: number;
      has_next: boolean;
      has_previous: boolean;
    };
  };
}> => {
  const query = new URLSearchParams();

  if (params?.page) query.set("page", String(params.page));
  if (params?.per_page) query.set("per_page", String(params.per_page));
  if (params?.staff_category) query.set("staff_category", params.staff_category);
  if (params?.status) query.set("status", params.status);
  if (params?.search) query.set("search", params.search);

  const queryString = query.toString();

  return apiFetch(
    `/registrar/staffs${queryString ? `?${queryString}` : ""}`
  );
};
export interface CreateRegistryStaffPayload {
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  email: string;
  phone_number?: string | null;
  staff_category: "ACADEMIC" | "NON_ACADEMIC";
  job_title: string;
  employment_type: string;
  faculty_id?: string;
  department_id?: string;
  admin_unit?: string;
  office_section?: string;
  work_location?: string;
}

export const createRegistryStaff = (payload: CreateRegistryStaffPayload) =>
  apiFetch("/registrar/staffs/new", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const resendRegistryStaffActivation = (email: string) =>
  apiFetch("/auth/staff/resend-verification", {
    method: "POST",
    body: JSON.stringify({
      email,
    }),
  });
export const updateRegistryStaffStatus = (
  userId: string,
  isActive: boolean
) =>
  apiFetch(`/registrar/staffs/${userId}/status`, {
    method: "PATCH",
    body: JSON.stringify({
      is_active: isActive,
    }),
  });
  export interface RegistryDepartmentOption {
  id: string;
  name: string;
  code: string;
}

export interface RegistryFacultyOption {
  id: string;
  name: string;
  code: string;
  departments: RegistryDepartmentOption[];
}

export interface RegistryFilterOptions {
  faculties: RegistryFacultyOption[];
  staff_categories: {
    value: string;
    label: string;
  }[];
  employment_types: {
    value: string;
    label: string;
  }[];
  admin_units: string[];
  account_statuses: {
    value: string;
    label: string;
  }[];
}
export const getRegistryStaffFilterOptions = (): Promise<{
  success: boolean;
  message: string;
  data: RegistryFilterOptions;
}> => apiFetch("/registrar/staffs/filter-options");

// ==========================================
// REGISTRY PROGRAMME CHANGE
// ==========================================

export interface ProgrammeChangeFaculty {
  id: string;
  name: string;
  code: string;
}

export interface ProgrammeChangeDepartment {
  id: string;
  name: string;
  code: string;
  faculty: ProgrammeChangeFaculty;
}

export interface ProgrammeChangeProgramme {
  id: string;
  name: string;
  code: string;
  duration_years: number;
  department: ProgrammeChangeDepartment;
}

export interface ProgrammeChangeStudent {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  matric_number: string;
  current_level: number;
}

export interface ProgrammeChangeReview {
  stage: string;
  decision: string;
  comments: string | null;
  reviewed_at: string;
}

export interface ProgrammeChangeRequest {
  id: string;
  request_number: string;
  reason: string;
  status: string;
  current_stage: string;
  submitted_at: string;
  completed_at: string | null;
  student: ProgrammeChangeStudent;
  current_programme: ProgrammeChangeProgramme;
  requested_programme: ProgrammeChangeProgramme;
  reviews: ProgrammeChangeReview[];
}

export interface ProgrammeChangeRequestsResponse {
  success: boolean;
  message: string;
  data: {
    items: ProgrammeChangeRequest[];
    total: number;
    page: number;
    per_page: number;
  };
}

export interface ProgrammeChangeReviewPayload {
  decision: "APPROVED" | "REJECTED";
  comments: string;
}

// Registry programme change dashboard
export const getRegistryProgrammeChangeDashboard = () =>
  apiFetch("/registrar/programme-change/registry/dashboard");

export const getRegistryProgrammeChangeRequests = (params?: {
  page?: number;
  per_page?: number;
  status?: string;
}): Promise<ProgrammeChangeRequestsResponse> => {
  const query = new URLSearchParams();

  if (params?.page) {
    query.set("page", String(params.page));
  }

  if (params?.per_page) {
    query.set("per_page", String(params.per_page));
  }

  if (params?.status) {
    query.set("status", params.status);
  }

  const queryString = query.toString();

  return apiFetch(
    `/programme-change/registry/requests${queryString ? `?${queryString}` : ""}`
  );
};
// Registry programme change requests


// Programme change review history/queue
export const getProgrammeChangeReviews = (params?: {
  page?: number;
  per_page?: number;
}) => {
  const query = new URLSearchParams();

  if (params?.page) {
    query.set("page", String(params.page));
  }

  if (params?.per_page) {
    query.set("per_page", String(params.per_page));
  }

  const queryString = query.toString();

  return apiFetch(
    `/programme-change/reviews${queryString ? `?${queryString}` : ""}`
  );
};

export const reviewProgrammeChangeRequest = (
  requestId: string,
  payload: ProgrammeChangeReviewPayload
) =>
  apiFetch(`/programme-change/${encodeURIComponent(requestId)}/review`, {
    method: "POST",
    body: JSON.stringify(payload),
  });