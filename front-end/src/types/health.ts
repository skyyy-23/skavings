export type HealthResponse = {
  status: 'ok' | 'error'
  service: string
  database: 'connected' | 'unavailable'
  timestamp: string
}
