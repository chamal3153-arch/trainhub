'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ChevronsLeft, ChevronsRight, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'sidebar-collapsed'

/**
 * Sidebar shell used by the admin, learner and preview layouts.
 * - Desktop (md and up): sits in the page and can be collapsed to icons.
 * - Phones (below md): hidden off-screen; a menu button slides it in as a drawer.
 */
export function CollapsibleSidebar({ className, children }: { className?: string; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    try { setCollapsed(localStorage.getItem(STORAGE_KEY) === '1') } catch {}
  }, [])

  // Close the phone drawer whenever the page changes
  useEffect(() => { setMobileOpen(false) }, [pathname])

  // Escape closes the drawer; lock page scroll while it is open
  useEffect(() => {
    if (!mobileOpen) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [mobileOpen])

  function toggle() {
    setCollapsed(prev => {
      const next = !prev
      try { localStorage.setItem(STORAGE_KEY, next ? '1' : '0') } catch {}
      return next
    })
  }

  // Tapping any link inside the drawer closes it
  function onAsideClick(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest('a')) setMobileOpen(false)
  }

  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
        aria-expanded={mobileOpen}
        className="md:hidden fixed top-2.5 left-3 z-40 w-10 h-10 flex items-center justify-center rounded-xl bg-[#1E1B4B] text-white shadow-lg active:scale-95 transition-transform"
      >
        <Menu className="w-5 h-5" />
      </button>

      <div
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
        className={cn(
          'md:hidden fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] transition-opacity duration-200',
          mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
      />

      <aside
        data-collapsed={collapsed ? 'true' : 'false'}
        data-open={mobileOpen ? 'true' : 'false'}
        onClick={onAsideClick}
        className={cn('sb', className)}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
          className="sb-mobile-close md:hidden absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center rounded-lg text-violet-200 hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>
        {children}
        <div className="sb-collapse px-3 pb-3 hidden md:block">
          <button
            type="button"
            onClick={toggle}
            title={label}
            aria-label={label}
            aria-expanded={!collapsed}
            className="sb-item flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm text-violet-400/70 hover:bg-white/[0.07] hover:text-white transition-all"
          >
            {collapsed ? <ChevronsRight className="w-4 h-4 shrink-0" /> : <ChevronsLeft className="w-4 h-4 shrink-0" />}
            <span className="sb-hide">Collapse</span>
          </button>
        </div>
      </aside>
    </>
  )
}
