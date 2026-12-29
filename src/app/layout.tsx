import type {Metadata} from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase';
import { cookies } from 'next/headers';
import { BackgroundAtmosphere } from '@/components/vault/BackgroundAtmosphere';

export const metadata: Metadata = {
  title: 'MWR VAULT',
  description: 'Private media archive for artists',
  icons: {
    icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiByeD0iOCIgZmlsbD0iYmxhY2siLz48cGF0aCBkPSJNMTYgNmExMCAxMCAwIDEgMCAwIDIwIDEwIDEwIDAgMCAwIDAtMjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWRhc2hhcnJheT0iMiwyIiBvcGFjaXR5PSIwLjQiLz48cGF0aCBkPSJNMjQgOEwxMCAxNWw1IDMgOS04eiIgZmlsbD0id2hpdGUiLz48cGF0aCBkPSJNMjQgOEwxOSAyNGwtNC02IDktMTB6IiBmaWxsPSJ3aGl0ZSIgb3BhY2l0eT0iMC44Ii8+PC9zdmc+',
  },
};

const COLOR_PRESETS: Record<string, { primary: string, secondary: string }> = {
  default: { primary: '212 88% 64%', secondary: '36 92% 56%' },
  ocean: { primary: '200 90% 50%', secondary: '180 60% 70%' },
  lavender: { primary: '270 60% 65%', secondary: '260 40% 85%' },
  emerald: { primary: '150 70% 40%', secondary: '160 50% 80%' },
  rose: { primary: '330 65% 60%', secondary: '340 30% 80%' },
  sunset: { primary: '15 85% 60%', secondary: '40 90% 70%' },
  graphite: { primary: '220 10% 45%', secondary: '220 5% 75%' },
  midnight: { primary: '230 60% 40%', secondary: '215 30% 60%' },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const theme = cookieStore.get('mwr_theme')?.value || 'dark';
  const colorScheme = cookieStore.get('mwr_color_scheme')?.value || 'default';
  
  const selectedPreset = COLOR_PRESETS[colorScheme] || COLOR_PRESETS.default;

  return (
    <html lang="en" className={theme} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const savedTheme = localStorage.getItem('mwr_theme') || 'dark';
                  document.documentElement.classList.toggle('dark', savedTheme === 'dark');
                  
                  const presets = ${JSON.stringify(COLOR_PRESETS)};
                  const savedScheme = localStorage.getItem('mwr_color_scheme') || 'default';
                  const preset = presets[savedScheme] || presets.default;
                  
                  document.documentElement.style.setProperty('--primary', preset.primary);
                  document.documentElement.style.setProperty('--accent', preset.primary);
                  document.documentElement.style.setProperty('--secondary', preset.secondary);
                  document.documentElement.style.setProperty('--ring', preset.primary);
                } catch (e) {}
              })();
            `,
          }}
        />
        <style dangerouslySetInnerHTML={{ __html: `
          :root {
            --primary: ${selectedPreset.primary};
            --accent: ${selectedPreset.primary};
            --secondary: ${selectedPreset.secondary};
            --ring: ${selectedPreset.primary};
          }
        ` }} />
      </head>
      <body className="font-body antialiased bg-background text-foreground relative">
        <FirebaseClientProvider>
          <BackgroundAtmosphere />
          {children}
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
