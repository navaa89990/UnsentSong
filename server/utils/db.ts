import type { D1Database } from '@cloudflare/workers-types'
import type { H3Event } from 'h3'

interface CloudflareBindings {
  DB?: D1Database
  TURNSTILE_SECRET_KEY?: string
}

export function getCloudflareEnv(event: H3Event): CloudflareBindings {
  return (event.context.cloudflare?.env as CloudflareBindings | undefined) ?? {}
}

export function getD1Database(event: H3Event): D1Database {
  const db = getCloudflareEnv(event).DB

  if (!db) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Database tidak tersedia',
      message: 'Binding database Cloudflare D1 (DB) belum terkonfigurasi.',
    })
  }

  return db
}

export function getTurnstileSecretKey(event: H3Event): string {
  const config = useRuntimeConfig(event)
  const cfEnv = getCloudflareEnv(event)

  return (config.turnstileSecretKey || cfEnv.TURNSTILE_SECRET_KEY || '').trim()
}
