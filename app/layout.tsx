import type { Metadata, Viewport } from 'next'
import { Nunito, Nunito_Sans } from 'next/font/google'

import './globals.css'
import { AuthProvider } from "@/contexts/auth-context"
import { ThemeProvider } from "@/components/theme-provider"

const nunito = Nunito({
  subsets: ['latin'],
  variable: '--font-nunito',
})

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  variable: '--font-nunito-sans',
})

export const metadata: Metadata = {
  title: 'StudyFlow - Organiza tu Vida Estudiantil',
  description: 'App para estudiantes: organiza tareas, planes de estudio, horarios y notas interactivas en un solo lugar.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://studyflow.app/',
    title: 'StudyFlow - Organiza tu Vida Estudiantil',
    description: 'Gestiona tus tareas, horarios y notas de forma facil y rapida.',
    siteName: 'StudyFlow',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'StudyFlow App Preview',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StudyFlow - Organiza tu Vida Estudiantil',
    description: 'Gestiona tus tareas, horarios y notas de forma facil y rapida.',
    images: ['/og-image.svg'],
    creator: '@studyflow',
  },
  themeColor: '#8b5cf6',
}

export const viewport: Viewport = {
  themeColor: '#d4c5f0',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`${nunito.variable} ${nunitoSans.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <AuthProvider>
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
