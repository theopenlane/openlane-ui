import React from 'react'

const CountPill: React.FC<{ count: number }> = ({ count }) => <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-card px-1.5 text-xs font-normal">{count}</span>

export default CountPill
