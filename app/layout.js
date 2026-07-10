import './globals.css';
import { AuthProvider } from '@/components/AuthContext';
import Header from '@/components/Header';

export const metadata = {
  title: 'HomeHub Zimbabwe — Find your next home',
  description: 'Browse verified houses, cottages and apartments to rent across Zimbabwe.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <style>{`:root{--font-poppins:'Poppins';--font-inter:'Inter'}`}</style>
      </head>
      <body>
        <AuthProvider>
          <Header />
          <main className="min-h-[70vh]">{children}</main>
          <footer className="mt-16 border-t border-line bg-bg-soft py-8 text-center text-sm text-ink-soft">
            <p>© {new Date().getFullYear()} HomeHub Zimbabwe · Demo build</p>
            <p className="mt-1">Next.js + Postgres + Vercel Blob</p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
