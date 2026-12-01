export const toDecimalInputValue = (raw: string): string => {
  const [whole, ...fraction] = raw.replace(/[^\d.]/g, '').split('.')
  return fraction.length ? `${whole}.${fraction.join('')}` : whole
}

export const toIntegerInputValue = (raw: string): string => raw.replace(/\D/g, '')
