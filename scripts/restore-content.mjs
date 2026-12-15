// Restore the Git snapshot only when the database has no editorial content.
import { getPayload } from 'payload'
import config from '../payload.config.ts'
import pg from 'pg'
import { readFile } from 'node:fs/promises'

const payload = await getPayload({ config })
const collections = ['service-categories', 'treatments', 'specialists', 'projects', 'offers', 'results', 'reviews', 'price-sections', 'documents', 'files', 'media', 'faq', 'news', 'page-copy']
let populated = false
for (const collection of collections) {
  if ((await payload.count({ collection, overrideAccess: true })).totalDocs) { populated = true; break }
}
if (populated) {
  console.log('Content already exists; Git snapshot skipped.')
} else {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  try {
    await client.query(await readFile(new URL('../content/content.sql', import.meta.url), 'utf8'))
    console.log('Git content snapshot restored.')
  } finally { await client.end() }
}
await payload.db.destroy()
process.exit(0)
