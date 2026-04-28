import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Werewolf',
  description: 'A social deduction game',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{
        fontFamily: 'monospace',
        maxWidth: '600px',
        margin: '0 auto',
        padding: '20px',
        lineHeight: '1.5',
      }}>
        {children}
      </body>
    </html>
  )
}
