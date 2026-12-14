'use client'

import { useEffect, useState } from 'react'
import { GraduationCap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { APP_NAME } from '@/lib/brand'

/**
 * The logo + name shown at the top of the app sidebars. Reads the current
 * org's custom name/logo (RLS-scoped) and falls back to the platform name.
 * The accent colour is themed globally via CSS variables, so this needs no
 * colour prop.
 */
export function BrandMark({ subtitle }: { subtitle?: string }) {
  const [name, setName] = useState(APP_NAME)
  const [logo, setLogo] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    createClient()
      .from('organizations')
      .select('name, logo_url')
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return
        if (data.name) setName(data.name)
        if (data.logo_url) setLogo(data.logo_url)
      })
    return () => { active = false }
  }, [])

  return (
    <div className="flex items-center gap-3 min-w-0">
      {logo ? (
        <img
          src={logo}
          alt={name}
          className="w-8 h-8 rounded-lg object-contain bg-white/10 shrink-0"
        />
      ) : (
        <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center shadow-md shrink-0">
          <GraduationCap className="w-4 h-4 text-white" />
        </div>
      )}
      <div className="sb-hide min-w-0">
        <p className="text-white font-semibold text-sm leading-none truncate">{name}</p>
        {subtitle && <p className="text-violet-500 text-[10px] mt-0.5 leading-none">{subtitle}</p>}
      </div>
    </div>
  )
}
