'use client'

import React, { useEffect, useState } from 'react'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'sidebar-collapsed'

/**
 * Sidebar shell with a collapse button. Collapsed, it narrows to icons only:
 * anything marked `sb-hide` is hidden and `sb-item` rows centre their icon
 * (see the "Collapsible sidebar" rules in globals.css). The choice is
 * remembered in this browser.
 */
export function CollapsibleSidebar({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try { setCollapsed(localStorage.getItem(STORAGE_KEY) === '1') } catch {}
  }, [])

  function toggle() {
    setCollapsed(prev => {
      const next = !prev
      try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0') } catch {}
      return next
    })
  }

  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <aside data-collapsed={collapsed ? 'true' : 'false'} className={cn('sb', className)}>
      {children}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={toggle}
          title={label}
          aria-label={label}
          aria-expanded={!collapsed}
          className="sb-item flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm text-violet-400/70 hover:bg-white/[0.07] hover:text-white transition-all"
        >
          {collapsed
            ? <ChevronsRight className="w-4 h-4 shrink-0" />
            : <ChevronsLeft className="w-4 h-4 shrink-0" />}
          <span className="sb-hide">Collapse</span>
        </button>
      </div>
    </aside>
  )
}
