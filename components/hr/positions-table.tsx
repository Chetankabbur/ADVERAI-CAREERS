'use client'

import { useMemo, useState } from 'react'
import { Briefcase, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import type { Position, PositionStatus } from '@/lib/position-constants'
import { formatPositionDate } from '@/lib/format'

type StatusFilter = 'All' | PositionStatus

type PositionsTableProps = {
  positions: Position[]
  onCreate: () => void
  onEdit: (position: Position) => void
  onDelete: (position: Position) => void
}

export function PositionsTable({ positions, onCreate, onEdit, onDelete }: PositionsTableProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')

  const filteredPositions = useMemo(() => {
    const query = search.trim().toLowerCase()
    return positions.filter((position) => {
      const matchesStatus = statusFilter === 'All' || position.status === statusFilter
      const matchesQuery =
        !query ||
        [position.jobTitle, position.department, position.jobLocation, position.requiredSkills].some((value) =>
          value.toLowerCase().includes(query),
        )
      return matchesStatus && matchesQuery
    })
  }, [positions, search, statusFilter])

  const hasFilters = search.trim().length > 0 || statusFilter !== 'All'

  return (
    <>
      <div className="hr-page-heading">
        <div>
          <p className="eyebrow">Hiring workspace</p>
          <h1 id="hr-page-title">Positions</h1>
          <p className="hr-page-subtitle">
            Every saved role lives here. Open positions are published to the careers page automatically.
          </p>
        </div>
        <button className="hr-button hr-button--primary" type="button" onClick={onCreate}>
          <Plus size={16} aria-hidden="true" />
          Create position
        </button>
      </div>

      {positions.length === 0 ? (
        <div className="hr-empty">
          <div className="hr-empty-icon" aria-hidden="true">
            <Briefcase size={19} />
          </div>
          <h2>No positions yet</h2>
          <p>Create your first job position. It will be saved to MySQL and appear in this table straight away.</p>
          <button className="hr-button hr-button--primary" type="button" onClick={onCreate}>
            <Plus size={16} aria-hidden="true" />
            Create position
          </button>
        </div>
      ) : (
        <>
          <div className="hr-toolbar">
            <label className="hr-search">
              <span className="sr-only">Search positions</span>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, team, location or skills"
              />
            </label>

            <label className="hr-filter">
              <span className="sr-only">Filter by status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              >
                <option value="All">All statuses</option>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </label>

            <span className="hr-result-count" aria-live="polite">
              {filteredPositions.length} of {positions.length} {positions.length === 1 ? 'position' : 'positions'}
            </span>
          </div>

          {filteredPositions.length === 0 ? (
            <div className="hr-empty">
              <div className="hr-empty-icon" aria-hidden="true">
                <Search size={18} />
              </div>
              <h2>No matching positions</h2>
              <p>Try a different search term or status filter to find the role you are looking for.</p>
              {hasFilters && (
                <button
                  className="hr-button hr-button--secondary"
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('All')
                  }}
                >
                  <X size={15} aria-hidden="true" />
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="hr-table-card">
              <div
                className="hr-table-wrap"
                role="region"
                aria-label="Saved job positions. Scroll horizontally to see every column."
                tabIndex={0}
              >
                <table className="hr-table">
                  <caption className="sr-only">Saved job positions</caption>
                  <thead>
                    <tr>
                      <th scope="col">Job title</th>
                      <th scope="col">Department</th>
                      <th scope="col">Location</th>
                      <th scope="col">Experience</th>
                      <th scope="col">Openings</th>
                      <th scope="col">Status</th>
                      <th scope="col">Created</th>
                      <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPositions.map((position) => (
                      <tr key={position.id}>
                        <th scope="row">
                          <span className="hr-table-title">{position.jobTitle}</span>
                        </th>
                        <td>{position.department}</td>
                        <td>{position.jobLocation}</td>
                        <td>{position.experienceRequired}</td>
                        <td>{position.numberOfOpenings}</td>
                        <td>
                          <span className={`hr-status hr-status--${position.status.toLowerCase()}`}>{position.status}</span>
                        </td>
                        <td>{formatPositionDate(position.createdAt)}</td>
                        <td>
                          <div className="hr-row-actions">
                            <button
                              className="hr-icon-button"
                              type="button"
                              onClick={() => onEdit(position)}
                              aria-label={`Edit ${position.jobTitle}`}
                              title="Edit position"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              className="hr-icon-button hr-icon-button--danger"
                              type="button"
                              onClick={() => onDelete(position)}
                              aria-label={`Delete ${position.jobTitle}`}
                              title="Delete position"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
