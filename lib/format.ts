const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function formatPositionDate(value: string) {
  return dateFormatter.format(new Date(value))
}

export function formatApplicationDateTime(value: string) {
  return `${dateTimeFormatter.format(new Date(value))} UTC`
}
