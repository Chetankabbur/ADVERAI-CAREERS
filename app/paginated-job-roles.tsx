'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Position } from '@/lib/positions'
import { JobRoles } from '@/components/jobs/job-roles'

const ROLES_PER_PAGE = 4

const buttonBase =
    'grid size-10 cursor-pointer place-items-center rounded-full border text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40'
const idleButton = 'border-border bg-card hover:border-primary hover:text-primary'
const activeButton = 'border-primary bg-primary text-primary-foreground'

export function PaginatedJobRoles({ jobs }: { jobs: Position[] }) {
    const [page, setPage] = useState(1)

    const totalPages = Math.max(1, Math.ceil(jobs.length / ROLES_PER_PAGE))
    // keeps the page valid if the number of open roles drops
    const currentPage = Math.min(page, totalPages)
    const start = (currentPage - 1) * ROLES_PER_PAGE
    const visibleJobs = jobs.slice(start, start + ROLES_PER_PAGE)

    return (
        <div>
            <JobRoles jobs={visibleJobs} />

            {totalPages > 1 && (
                <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Open roles pagination">
                    <button type="button" className={`${buttonBase} ${idleButton}`} onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page">
                        <ChevronLeft size={16} aria-hidden="true" />
                    </button>
                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                        <button
                            key={number}
                            type="button"
                            className={`${buttonBase} ${number === currentPage ? activeButton : idleButton}`}
                            onClick={() => setPage(number)}
                            aria-label={`Page ${number}`}
                            aria-current={number === currentPage ? 'page' : undefined}
                        >
                            {number}
                        </button>
                    ))}
                    <button type="button" className={`${buttonBase} ${idleButton}`} onClick={() => setPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page">
                        <ChevronRight size={16} aria-hidden="true" />
                    </button>
                </nav>
            )}
        </div>
    )
}
