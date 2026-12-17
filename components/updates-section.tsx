"use client"

import { SyncButton } from "./sync-button"
import { PageTitle } from "./page-title"
import { motion } from "framer-motion"
import {
  Bug,
  CheckCircle2,
  Info,
  Sparkles,
} from "lucide-react"
import { useAdminControl } from "@/lib/admin-control"
import { useAuth } from "@/lib/auth-context"

const updateIcons = { bug: Bug, fix: CheckCircle2, update: Sparkles, info: Info }

import type { TabType } from "@/lib/app-types"

interface UpdatesSectionProps {
  onNavigate?: (tab: TabType) => void
}

export function UpdatesSection({ onNavigate }: UpdatesSectionProps) {
  const { announcements } = useAdminControl()
  const { isLoading, refreshData } = useAuth()

  const typeLabel: Record<string, string> = {
    bug: "Bug Report",
    fix: "Bug Fix",
    update: "Update",
    info: "Info",
  }

  return (
    <div className="min-h-full pt-[3.75rem] pb-20 px-3 sm:px-4 lg:px-8 lg:pb-8 w-full">
      <div className="section-intro flex justify-between items-start mb-8">
        <div>
          <PageTitle page="updates" label="Account">What’s <em>new</em></PageTitle>
        </div>
        <div className="flex items-center gap-2">
          <SyncButton subject="updates" onSync={refreshData} busy={isLoading} />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900/60 ring-1 ring-white/5 rounded-2xl p-4 flex items-center justify-between mb-6"
      >
        <p className="text-xs text-zinc-400 font-medium">
          Found a bug?{" "}
          <button onClick={() => onNavigate?.("feedback")} className="text-emerald-400 hover:text-emerald-300 font-bold transition-colors bg-none border-none cursor-pointer p-0 text-xs">
            Let us know
          </button>
        </p>
      </motion.div>

      <div className="news-feed space-y-4">
        {announcements.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-zinc-900/60 ring-1 ring-white/5 rounded-2xl p-8 text-center"
          >
            <p className="text-sm font-semibold text-zinc-400">No announcements yet</p>
          </motion.div>
        ) : (
          announcements.map((item, i) => {
            const Icon = updateIcons[item.type] || Info
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.025 }}
                className="release-entry group bg-zinc-900/40 ring-1 ring-white/5 rounded-2xl p-5 hover:ring-zinc-700 hover:bg-zinc-900/60 transition-all relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/0 via-emerald-500/0 to-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="news-story flex items-start gap-4 relative z-10">
                  <div className="theme-mark">
                    <Icon size={21} aria-hidden />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="release-kind">
                        {typeLabel[item.type] || item.type}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-medium">{item.date}</span>
                    </div>
                    <p className="text-sm font-bold text-zinc-200 mt-2">{item.title}</p>
                    <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{item.body}</p>
                  </div>
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}
