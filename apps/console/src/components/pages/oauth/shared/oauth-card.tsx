type OAuthCardProps = {
  children: React.ReactNode
}

export const OAuthCard: React.FC<OAuthCardProps> = ({ children }) => (
  <main className="flex min-h-screen w-full items-center justify-center bg-surface-0 px-4 py-12 dark:bg-dk-surface-0">
    <div className="flex w-full max-w-xl flex-col gap-6 rounded-lg border border-border bg-card p-6 shadow-md sm:p-8">{children}</div>
  </main>
)
