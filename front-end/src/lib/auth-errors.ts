import axios from 'axios'

type LaravelErrorResponse = {
  message?: string
  errors?: Record<string, string[]>
}

export function getApiFieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError<LaravelErrorResponse>(error)) {
    return {}
  }

  const fieldErrors = error.response?.data.errors ?? {}

  return Object.fromEntries(
    Object.entries(fieldErrors).map(([field, messages]) => [field, messages[0] ?? 'Invalid value.']),
  )
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError<LaravelErrorResponse>(error)) {
    return fallback
  }

  const fieldErrors = error.response?.data.errors
  if (fieldErrors) {
    const firstError = Object.values(fieldErrors)[0]?.[0]
    if (firstError) {
      return firstError
    }
  }

  return error.response?.data.message ?? fallback
}
