#!/usr/bin/env node
/**
 * Contract drift check.
 *
 * Compares the routes exposed by the running backend with the routes this
 * frontend was written against (`scripts/api-contract.json`). Fails on any
 * addition or removal so the API layer cannot silently fall behind.
 *
 * Usage: npm run api:check   (backend must be running)
 */

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const baseUrl = (process.env.API_URL ?? 'http://localhost:3000').replace(/\/+$/, '')

function normalize(route) {
  return route
    .replace(/\{[^}]+\}/g, '{}')
    .replace(/\s+/g, ' ')
    .trim()
}

const METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head'])

async function main() {
  let spec
  try {
    const response = await fetch(`${baseUrl}/api-json`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    spec = await response.json()
  } catch (error) {
    console.error(`✖ Cannot read ${baseUrl}/api-json — is the backend running?`)
    console.error(`  ${error instanceof Error ? error.message : String(error)}`)
    process.exit(2)
  }

  const live = new Set()
  for (const [path, operations] of Object.entries(spec.paths ?? {})) {
    for (const method of Object.keys(operations)) {
      if (!METHODS.has(method)) continue
      live.add(normalize(`${method.toUpperCase()} ${path}`))
    }
  }

  const expected = new Set(
    JSON.parse(await readFile(join(here, 'api-contract.json'), 'utf8')).paths.map(normalize),
  )

  const added = [...live].filter((route) => !expected.has(route)).sort()
  const removed = [...expected].filter((route) => !live.has(route)).sort()

  if (added.length === 0 && removed.length === 0) {
    console.log(`✔ Contract matches (${live.size} routes)`)
    return
  }

  if (added.length) {
    console.error(`✖ ${added.length} route(s) exist on the server but not in the client contract:`)
    for (const route of added) console.error(`   + ${route}`)
  }
  if (removed.length) {
    console.error(`✖ ${removed.length} route(s) are in the client contract but gone from the server:`)
    for (const route of removed) console.error(`   - ${route}`)
  }
  console.error('\nUpdate src/lib/api/endpoints.ts and scripts/api-contract.json together.')
  process.exit(1)
}

await main()
