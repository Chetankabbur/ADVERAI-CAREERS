'use client'

import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { Position } from '@/lib/position-constants'
import { ApplicationModal } from '@/components/jobs/application-modal'
import { ApplicationSuccessModal } from '@/components/jobs/application-success-modal'
import type { ApplicationSubmission } from '@/components/jobs/types'

export function JobRoles({ jobs }: { jobs: Position[] }) {
  const [selectedJob, setSelectedJob] = useState<Position | null>(null)
  const [submission, setSubmission] = useState<ApplicationSubmission | null>(null)

  return (
    <>
      <div className="role-list">
        {jobs.map((job) => (
          <button
            className="role-row role-row-button"
            type="button"
            key={job.id}
            onClick={() => setSelectedJob(job)}
            aria-haspopup="dialog"
          >
            <span className="role-main">
              <span className="role-department">{job.department}</span>
              <span className="role-title">{job.jobTitle}</span>
            </span>
            <span className="role-meta">
              <span>{job.jobLocation}</span>
              <span>{job.employmentType}</span>
              <span>{job.experienceRequired}</span>
              <span>
                {job.numberOfOpenings} {job.numberOfOpenings === 1 ? 'opening' : 'openings'}
              </span>
            </span>
            <ArrowUpRight className="role-arrow" size={19} aria-hidden="true" />
          </button>
        ))}
      </div>

      {selectedJob && (
        <ApplicationModal
          key={selectedJob.id}
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onSubmitted={(result) => {
            setSelectedJob(null)
            setSubmission(result)
          }}
        />
      )}

      {submission && <ApplicationSuccessModal result={submission} onDone={() => setSubmission(null)} />}
    </>
  )
}
