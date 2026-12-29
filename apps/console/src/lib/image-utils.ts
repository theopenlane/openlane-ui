export const logoUrlFromDomain = (domain?: string): string | undefined => {
  const trimmed = domain?.trim()
  if (!trimmed) return undefined
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(trimmed)}&sz=128`
}
