export const formatDate = (value) => {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export const formatDateTime = (value) => {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

export const timeAgo = (value) => {
  if (!value) return '—'
  const diff = Date.now() - new Date(value).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export const formatNumber = (value) => new Intl.NumberFormat().format(Number(value || 0))
export const formatFileSize = (bytes) => {
  if (bytes === null || bytes === undefined) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = Number(bytes)
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit += 1 }
  return `${size.toFixed(size < 10 && unit > 0 ? 1 : 0)} ${units[unit]}`
}
export const getInitials = (name='') => name.split(' ').filter(Boolean).slice(0,2).map(s => s[0].toUpperCase()).join('') || 'U'
export const getErrorMessage = (error) => error?.response?.data?.message || error?.message || 'Something went wrong.'
