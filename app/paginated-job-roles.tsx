'use client'

import { useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Position } from '@/lib/positions'
import { JobRoles } from '@/components/jobs/job-roles'

const ROLES_PER_PAGE = 4

const buttonBase =
    'grid size-10 cursor-pointer place-items-center rounded-full border text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40'
const idleButton = 'border-border bg-card hover:border-primary hover:text-primary'
const activeButton = 'border-primary bg-primary text-primary-foreground'

function RoleItem({ job, open, onToggle }: { job: Position; open: boolean; onToggle: () => void }) {
    const formRef = useRef<HTMLDivElement>(null)
    const panelId = `role-panel-${job.id}`

    // reuses the existing application popup: JobRoles opens it from its (hidden) role button
    const openApplication = () => formRef.current?.querySelector<HTMLButtonElement>('.role-row-button')?.click()

    const details = [
        { label: 'Experience', value: job.experienceRequired },
        { label: 'Employment type', value: job.employmentType },
        { label: 'Location', value: job.jobLocation },
        { label: 'Salary range', value: job.salaryRange },
        { label: 'Openings', value: job.numberOfOpenings },
    ]

    return (
        <li className="overflow-hidden rounded-2xl border border-border bg-card">
            <h3>
                <button
                    type="button"
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left"
                    onClick={onToggle}
                    aria-expanded={open}
                    aria-controls={panelId}
                >
                    <span>
                        <span className="block text-xs font-bold uppercase tracking-widest text-primary">{job.department}</span>
                        <span className="mt-1 block text-lg font-bold">{job.jobTitle}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">{job.jobLocation} · {job.employmentType}</span>
                    </span>
                    <ChevronDown size={20} className={`shrink-0 text-primary transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
            </h3>

            {open && (
                <div id={panelId} className="border-t border-border p-5">
                    <h4 className="text-sm font-bold">Job description</h4>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-muted-foreground">{job.jobDescription}</p>
                    <h4 className="mt-4 text-sm font-bold">Required skills</h4>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-muted-foreground">{job.requiredSkills}</p>

                    <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {details.map((detail) => (
                            <div key={detail.label}>
                                <dt className="text-xs uppercase tracking-wider text-muted-foreground">{detail.label}</dt>
                                <dd className="mt-1 font-semibold">{detail.value}</dd>
                            </div>
                        ))}
                    </dl>

                    <button
                        type="button"
                        className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition hover:opacity-90"
                        onClick={openApplication}
                    >
                        Apply now <ArrowUpRight size={15} aria-hidden="true" />
                    </button>

                    <div ref={formRef} className="[&_.role-list]:border-0 [&_.role-row-button]:hidden">
                        <JobRoles jobs={[job]} />
                    </div>
                </div>
            )}
        </li>
    )
}

export function PaginatedJobRoles({ jobs }: { jobs: Position[] }) {
    const [page, setPage] = useState(1)
    const [openId, setOpenId] = useState<number | null>(null)

    const totalPages = Math.max(1, Math.ceil(jobs.length / ROLES_PER_PAGE))
    // keeps the page valid if the number of open roles drops
    const currentPage = Math.min(page, totalPages)
    const start = (currentPage - 1) * ROLES_PER_PAGE
    const visibleJobs = jobs.slice(start, start + ROLES_PER_PAGE)

    return (
        <div>
            <ul className="flex flex-col gap-3">
                {visibleJobs.map((job) => (
                    <RoleItem key={job.id} job={job} open={openId === job.id} onToggle={() => setOpenId(openId === job.id ? null : job.id)} />
                ))}
            </ul>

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