import React, { useId } from 'react'

export const ReviewSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const id = useId()
  return (
    <section className="flex flex-col gap-2" aria-labelledby={id}>
      <h3 id={id} className="font-semibold">
        {title}
      </h3>
      {children}
    </section>
  )
}
