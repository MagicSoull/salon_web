// Export editorial content only. Run with node --env-file=.env.local scripts/export-content.cjs.
const { Client } = require('pg')
const fs = require('node:fs')
const path = require('node:path')
const client = new Client({ connectionString: process.env.DATABASE_URL })
const ident = s => '"' + s.replaceAll('"', '""') + '"'
async function main() {
  await client.connect()
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const editorialTables = new Set(['about_page', 'about_page_rels', 'documents', 'faq', 'files', 'home_page', 'home_page_facts', 'home_page_statistics', 'media', 'news', 'offers', 'page_copy', 'price_sections', 'price_sections_groups', 'price_sections_groups_rows', 'projects', 'projects_rels', 'results', 'reviews', 'service_categories', 'site_settings', 'specialists', 'treatments'])
    const tables = (await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows
      .map(x => x.tablename).filter(x => editorialTables.has(x))
    const sql = ['-- Editorial content. Restore only into an empty Payload database.\nBEGIN;\nSET LOCAL session_replication_role = replica;\n']
    for (const table of tables) {
      const cols = (await client.query("SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position", [table])).rows.map(x => x.column_name)
      const literals = cols.map(c => `quote_nullable(${ident(c)}::text)`).join(" || ', ' || ")
      const rows = await client.query(`SELECT 'INSERT INTO public.${ident(table)} (${cols.map(ident).join(', ')}) VALUES (' || ${literals} || ');' AS statement FROM public.${ident(table)}`)
      sql.push(...rows.rows.map(x => x.statement + '\n'))
      if (cols.includes('id')) {
        const seq = (await client.query('SELECT pg_get_serial_sequence($1, $2) AS name', ['public.' + table, 'id'])).rows[0].name
        if (seq) sql.push(`SELECT setval('${seq}', COALESCE((SELECT max(id) FROM public.${ident(table)}), 1), EXISTS(SELECT 1 FROM public.${ident(table)}));\n`)
      }
    }
    sql.push('SET LOCAL session_replication_role = origin;\nCOMMIT;\n')
    fs.mkdirSync('content', { recursive: true })
    fs.writeFileSync(path.join('content', 'content.sql'), sql.join(''))
    await client.query('COMMIT')
    console.log(`Exported ${tables.length} editorial tables`)
  } finally { await client.end() }
}
main().catch(e => { console.error(e.message); process.exitCode = 1 })
