import { createClient } from '@supabase/supabase-js'
const admin = createClient(
  'https://YOUR_PROJECT_REF.supabase.co',
  (process.env.SUPABASE_SERVICE_ROLE_KEY || '')
)
const { data, error } = await admin.from('subjects').select('id, title, is_restricted, client_tag').limit(3)
if (error) console.error('ERROR:', error.message)
else console.log('OK columns exist. Sample:', JSON.stringify(data, null, 2))
