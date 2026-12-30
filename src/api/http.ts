import axios, { AxiosError } from 'axios'

/**
 * Same-origin client with session cookies. Axios copies the XSRF-TOKEN cookie into the
 * X-XSRF-TOKEN header on state-changing requests, which the backend requires.
 */
export const http = axios.create({
  withCredentials: true,
  // longer than a sleeping server needs, so a lost connection still ends in a message
  timeout: 130_000,
})

/** A normalized error so components never deal with Axios internals. */
export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Fired when a request that needed a session gets a 401, so the app can ask for a new sign-in. */
export const SIGNED_OUT = 'reviewai:signed-out'

const WAKING = 'We can’t reach the server. It may be waking up; try again in a minute.'

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status
    // the host answers 502 to 504 for a sleeping API, without a message of ours
    const unreachable = !error.response || (status !== undefined && status >= 502 && status <= 504)
    const message = error.response?.data?.message
      || (unreachable ? WAKING : 'Something went wrong. Please try again.')
    if (status === 401 && error.config?.url !== '/api/auth/me') window.dispatchEvent(new Event(SIGNED_OUT))
    return Promise.reject(new ApiError(message, status))
  },
)
