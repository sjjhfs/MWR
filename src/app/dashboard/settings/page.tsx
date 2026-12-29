
"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ShieldCheck, Sun, Moon, Palette, Settings2, Check, Sparkles, Wind, Layout } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { BackgroundAtmosphere, BackgroundStyle } from '@/components/vault/BackgroundAtmosphere';

const COLOR_PRESETS = [
  { id: 'default', name: 'Default', primary: '212 88% 64%', secondary: '36 92% 56%', hex: '#5aa3f4', secondaryHex: '#f7a826', accentHex: '#81a1f2' },
  { id: 'ocean', name: 'Ocean Blue', primary: '200 90% 50%', secondary: '180 60% 70%', hex: '#00a3ff', secondaryHex: '#7fffd4', accentHex: '#00c3ff' },
  { id: 'lavender', name: 'Lavender', primary: '270 60% 65%', secondary: '260 40% 85%', hex: '#a87ff5', secondaryHex: '#d8b4fe', accentHex: '#c084fc' },
  { id: 'emerald', name: 'Emerald', primary: '150 70% 40%', secondary: '160 50% 80%', hex: '#1db954', secondaryHex: '#a7f3d0', accentHex: '#34d399' },
  { id: 'rose', name: 'Rose', primary: '330 65% 60%', secondary: '340 30% 80%', hex: '#e91e63', secondaryHex: '#fbcfe8', accentHex: '#fb7185' },
  { id: 'sunset', name: 'Sunset', primary: '15 85% 60%', secondary: '40 90% 70%', hex: '#ff5722', secondaryHex: '#fde68a', accentHex: '#fb923c' },
  { id: 'graphite', name: 'Graphite', primary: '220 10% 45%', secondary: '220 5% 75%', hex: '#607d8b', secondaryHex: '#cbd5e1', accentHex: '#94a3b8' },
  { id: 'midnight', name: 'Midnight', primary: '230 60% 40%', secondary: '215 30% 60%', hex: '#3f51b5', secondaryHex: '#94a3b8', accentHex: '#6366f1' },
];

const BACKGROUND_PRESETS: { id: BackgroundStyle; name: string; icon: any }[] = [
  { id: 'aura', name: 'Aura', icon: Sparkles },
  { id: 'droplet', name: 'Droplet', icon: Sparkles },
  { id: 'liquid-flow', name: 'Liquid Flow', icon: Wind },
  { id: 'aurora', name: 'Aurora', icon: Wind },
  { id: 'nebula', name: 'Nebula', icon: Sparkles },
  { id: 'particles', name: 'Particles', icon: Sparkles },
  { id: 'caustics', name: 'Caustics', icon: Wind },
  { id: 'smoke', name: 'Smoke', icon: Wind },
];

export default function SettingsPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [colorScheme, setColorScheme] = useState('default');
  const [bgStyle, setBgStyle] = useState<BackgroundStyle>('aura');

  useEffect(() => {
    setMounted(true);
    // Load theme
    const savedTheme = localStorage.getItem('mwr_theme');
    if (savedTheme) setIsDarkMode(savedTheme === 'dark');
    else setIsDarkMode(true);

    // Load color scheme
    const savedScheme = localStorage.getItem('mwr_color_scheme');
    if (savedScheme) setColorScheme(savedScheme);

    // Load bg style
    const savedBg = localStorage.getItem('mwr_bg_style') as BackgroundStyle;
    if (savedBg) setBgStyle(savedBg);
  }, []);

  // Handle dark/light theme switching
  useEffect(() => {
    if (!mounted) return;
    const theme = isDarkMode ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('mwr_theme', theme);
    document.cookie = `mwr_theme=${theme}; path=/; max-age=31536000; SameSite=Lax`;
  }, [isDarkMode, mounted]);

  // Handle color scheme switching
  useEffect(() => {
    if (!mounted) return;
    const preset = COLOR_PRESETS.find(p => p.id === colorScheme) || COLOR_PRESETS[0];
    
    document.documentElement.style.setProperty('--primary', preset.primary);
    document.documentElement.style.setProperty('--accent', preset.primary);
    document.documentElement.style.setProperty('--secondary', preset.secondary);
    document.documentElement.style.setProperty('--ring', preset.primary);
    
    localStorage.setItem('mwr_color_scheme', colorScheme);
    document.cookie = `mwr_color_scheme=${colorScheme}; path=/; max-age=31536000; SameSite=Lax`;
  }, [colorScheme, mounted]);

  // Handle background style switching
  const handleBgChange = (id: BackgroundStyle) => {
    setBgStyle(id);
    localStorage.setItem('mwr_bg_style', id);
    document.cookie = `mwr_bg_style=${id}; path=/; max-age=31536000; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent('mwr_bg_change'));
  };

  if (!mounted) return null;

  const currentPreset = COLOR_PRESETS.find(p => p.id === colorScheme) || COLOR_PRESETS[0];

  return (
    <div className="max-w-5xl space-y-12 pb-24">
      <header>
        <div className="flex items-center gap-2 mb-2">
          <Settings2 className="w-4 h-4 text-primary animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-white/40">Vault Configuration</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-headline font-bold text-white tracking-tight">System Settings</h1>
      </header>

      <div className="grid grid-cols-1 gap-12">
        {/* VISUAL PARAMETERS SECTION */}
        <section className="space-y-8">
          <div className="flex items-center gap-3 px-2">
            <Layout className="w-4 h-4 text-primary" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">Interface parameters</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* VISUAL ENVIRONMENT CARD (Theme + Atmosphere) */}
            <div className="glass-morphism rounded-[2.5rem] border-white/10 p-8 md:p-10 shadow-2xl space-y-10 flex flex-col">
              {/* Theme Switcher (The Switch) */}
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Label className="text-lg font-bold text-white">Interface Theme</Label>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest">
                    {isDarkMode ? 'Liquid Deep Space' : 'Standard Contrast'}
                  </p>
                </div>
                <div className="flex items-center gap-4 p-2 bg-white/5 rounded-full border border-white/10 backdrop-blur-xl">
                  <div className={cn(
                    "p-2 rounded-full transition-all duration-500",
                    !isDarkMode ? "bg-amber-400/20 text-amber-400" : "text-white/10"
                  )}>
                    <Sun className="w-4 h-4" />
                  </div>
                  <Switch 
                    checked={isDarkMode} 
                    onCheckedChange={setIsDarkMode}
                    className="data-[state=checked]:bg-primary"
                  />
                  <div className={cn(
                    "p-2 rounded-full transition-all duration-500",
                    isDarkMode ? "bg-primary/20 text-primary" : "text-white/10"
                  )}>
                    <Moon className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Preview Frame (The Display) */}
              <div className="aspect-[16/10] relative rounded-3xl overflow-hidden border border-white/10 group shadow-2xl">
                <div className={cn(
                  "absolute inset-0 transition-colors duration-700",
                  isDarkMode ? "bg-[#020202]" : "bg-white"
                )} />
                <BackgroundAtmosphere forcedStyle={bgStyle} className="opacity-60" />
                
                <div className="absolute inset-0 glass-morphism opacity-30" />
                <div className="absolute inset-0 flex flex-col p-6">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 backdrop-blur-xl mb-4" />
                  <div className="mt-auto space-y-2">
                    <div className="h-1.5 rounded-full bg-white/20 w-1/3" />
                    <div className="h-1.5 rounded-full bg-white/10 w-1/2" />
                  </div>
                </div>
              </div>

              {/* Atmosphere Grid (The Buttons) */}
              <div className="space-y-4">
                <Label className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/30">Background Atmosphere</Label>
                <div className="grid grid-cols-4 gap-3">
                  {BACKGROUND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleBgChange(preset.id)}
                      className={cn(
                        "group relative flex flex-col items-center gap-2 p-2 rounded-xl border transition-all duration-500",
                        bgStyle === preset.id 
                          ? "bg-white/10 border-primary shadow-[0_0_15px_rgba(var(--primary),0.2)]" 
                          : "bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.07]"
                      )}
                      title={preset.name}
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center border transition-all duration-500",
                        bgStyle === preset.id ? "bg-primary/20 border-primary/40" : "bg-white/5 border-white/10"
                      )}>
                        <preset.icon className={cn(
                          "w-4 h-4",
                          bgStyle === preset.id ? "text-primary" : "text-white/20"
                        )} />
                      </div>
                      <span className={cn(
                        "text-[8px] font-bold uppercase tracking-[0.1em] text-center truncate w-full",
                        bgStyle === preset.id ? "text-white" : "text-white/40"
                      )}>
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* COLOR PALETTE CARD */}
            <div className="glass-morphism rounded-[2.5rem] border-white/10 p-8 md:p-10 shadow-2xl space-y-10 flex flex-col">
              {/* Standardized Header */}
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <Label className="text-lg font-bold text-white">Color Palette</Label>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest">Select a primary color accent</p>
                </div>
              </div>

              {/* Synchronized Display Frame */}
              <div className="aspect-[16/10] relative rounded-3xl overflow-hidden border border-white/10 group shadow-2xl bg-black/20">
                <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                  <div 
                    className="w-48 h-48 blur-[80px] rounded-full opacity-40 animate-pulse transition-all duration-1000"
                    style={{ backgroundColor: currentPreset.hex }}
                  />
                </div>
                <div className="absolute inset-0 glass-morphism opacity-30" />
                <div className="absolute inset-0 flex flex-col p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xl flex items-center justify-center">
                      <Palette className="w-4 h-4" style={{ color: currentPreset.hex }} />
                    </div>
                  </div>
                  <div className="space-y-2 mt-auto">
                    <div className="h-1.5 rounded-full bg-white/10 w-2/3" />
                    <div className="h-1.5 rounded-full w-1/2 opacity-60" style={{ backgroundColor: currentPreset.hex }} />
                  </div>
                </div>
              </div>

              {/* Standardized Presets Grid */}
              <div className="space-y-4">
                <Label className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/30">Palette Presets</Label>
                <div className="grid grid-cols-4 gap-4">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => setColorScheme(preset.id)}
                      className={cn(
                        "group relative flex flex-col items-center justify-center p-3 rounded-2xl border transition-all duration-500",
                        colorScheme === preset.id 
                          ? "bg-white/10 border-primary shadow-[0_0_20px_rgba(var(--primary),0.2)] scale-[1.02]" 
                          : "bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/[0.07]"
                      )}
                    >
                      <div 
                        className="w-10 h-10 rounded-full mb-3 flex items-center justify-center shadow-lg transition-all duration-500 group-hover:rotate-45 group-active:scale-90 relative overflow-hidden"
                        style={{ 
                          background: `conic-gradient(from 0deg, ${preset.hex} 0% 120deg, ${preset.secondaryHex} 120% 240deg, ${preset.accentHex} 240% 360deg)` 
                        }}
                      >
                        <div className="absolute inset-0 bg-white/10 group-hover:bg-transparent transition-colors" />
                        {colorScheme === preset.id && (
                          <div className="bg-white rounded-full p-1 shadow-2xl z-10 animate-in zoom-in duration-300">
                            <Check className="w-2.5 h-2.5 text-black" />
                          </div>
                        )}
                      </div>
                      <span className={cn(
                        "text-[8px] font-bold uppercase tracking-[0.2em] transition-colors truncate w-full text-center",
                        colorScheme === preset.id ? "text-white" : "text-white/40 group-hover:text-white/60"
                      )}>
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECURITY ARCHITECTURE SECTION */}
        <section className="space-y-8 pt-8">
          <div className="flex items-center gap-3 px-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/60">Administrative Security</h3>
          </div>

          <div className="glass-morphism rounded-[2.5rem] border-white/10 p-8 md:p-10 shadow-2xl max-w-2xl">
            <div className="flex items-start justify-between gap-8">
              <div className="space-y-4 flex-1">
                <div>
                  <Label className="text-xl font-bold text-white block">Admin Gateway</Label>
                  <p className="text-[11px] text-white/40 uppercase tracking-widest mt-1">Maintenance & Sync Console</p>
                </div>
                <p className="text-xs text-white/30 leading-relaxed max-w-md">
                  Access the administrative environment to manage temporary passes, reconcile asset registries, and perform deep vault synchronization.
                </p>
                <Button 
                  onClick={() => router.push('/admin/dashboard')}
                  className="bg-primary/10 border border-primary/20 text-primary font-bold rounded-2xl hover:bg-primary/20 transition-all text-[10px] uppercase tracking-[0.2em] px-8 h-12 shadow-xl shadow-primary/5"
                >
                  Access Gateway
                </Button>
              </div>
              <div className="w-16 h-16 rounded-[1.5rem] bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0 shadow-2xl shadow-primary/10">
                <ShieldCheck className="w-8 h-8 text-primary" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
