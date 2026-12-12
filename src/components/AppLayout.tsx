import React from 'react';
import {
  Home,
  BarChart3,
  Droplets,
  Truck,
  Users,
  Wallet,
  Settings,
  LogOut,
  Repeat,
  Plus,
} from 'lucide-react';
import { useEstate } from '../context/EstateContext';
import { t } from '../i18n/translations';
import { calculateTankStock } from '../utils/calculations';
import { MobileInstallBanner } from './MobileInstallBanner';

export type NavTab =
  | 'dashboard'
  | 'reports'
  | 'daily'
  | 'lorry'
  | 'workers'
  | 'scrap_expenses'
  | 'settings';

interface AppLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const { lang, setLang, user, isCloudConnected, db, loginDemo, logout } = useEstate();

  const isOwner = user?.role === 'owner';

  const tank = calculateTankStock(
    db.dailyLogs,
    db.lorryCollections,
    db.settings.defaultFactor,
    db.settings.defaultRatePerKg
  );

  const tankPct = Math.min(
    100,
    Math.round((tank.currentLiters / Math.max(100, db.settings.tankCapacityLiters)) * 100)
  );

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return t(lang, 'සුබ උදෑසනක්!', 'Good morning!');
    if (h < 17) return t(lang, 'සුබ දහවලක්!', 'Good afternoon!');
    return t(lang, 'සුබ සැන්දෑවක්!', 'Good evening!');
  })();

  const sidebarItems: Array<{
    id: NavTab;
    si: string;
    en: string;
    icon: React.FC<{ className?: string }>;
    ownerOnly?: boolean;
  }> = [
    { id: 'dashboard', si: 'ප්‍රධාන පුවරුව', en: 'Home', icon: Home },
    { id: 'reports', si: 'වාර්තා සහ ලාභය', en: 'Statistics & P&L', icon: BarChart3, ownerOnly: true },
    { id: 'daily', si: 'දෛනික කිරි සටහන්', en: 'Daily Latex', icon: Droplets },
    { id: 'lorry', si: 'ලොරි සහ ටැංකිය', en: 'Lorry & Tank', icon: Truck },
    { id: 'workers', si: 'සේවකයින් සහ වැටුප්', en: 'Workers & Pay', icon: Users },
    { id: 'scrap_expenses', si: 'ඔට්ටපාලු සහ වියදම්', en: 'Scrap & Expenses', icon: Wallet },
    { id: 'settings', si: 'සැකසුම්', en: 'Settings', icon: Settings, ownerOnly: true },
  ];

  const visibleSidebar = sidebarItems.filter((item) => !item.ownerOnly || isOwner);

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f6f7f6] text-[#141a15]">
      {/* Minimalist Light Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-100 z-30">
        <div className="p-5 flex items-center gap-3.5">
          <img
            src="/app-logo.png"
            alt="App Icon"
            className="w-11 h-11 rounded-full object-cover shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-400">{greeting}</div>
            <h1 className="font-extrabold text-sm text-[#141a15] truncate">
              {db.settings.estateName}
            </h1>
          </div>
        </div>

        {/* Soft Lime Tank Mini Card */}
        <div className="px-4 pb-2">
          <div
            onClick={() => handleNavClick('lorry')}
            className="bg-[#d8f59d] rounded-[22px] p-4 cursor-pointer transition hover:brightness-[0.98]"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#233319]">
              <span>{t(lang, 'බැරල් 3 (630 L)', '3 Barrels (630 L)')}</span>
              <span className="bg-white/75 px-2 py-0.5 rounded-full text-[11px] font-extrabold text-[#141a15]">
                {tankPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold text-[#141a15] mt-1">
              {tank.currentLiters.toLocaleString()} L
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {visibleSidebar.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#d8f59d] text-[#141a15]'
                    : 'text-slate-500 hover:bg-[#f6f7f6] hover:text-[#141a15]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span>{lang === 'si' ? item.si : item.en}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#141a15] truncate">{user?.fullName}</div>
              <div className="text-[11px] text-slate-400">
                {isOwner ? t(lang, 'වතු හිමිකරු', 'Owner') : t(lang, 'වතු පාලක', 'Supervisor')}
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title={t(lang, 'ඉවත් වන්න', 'Logout')}
              className="w-9 h-9 rounded-full bg-[#f6f7f6] hover:bg-rose-50 hover:text-rose-600 text-slate-500 flex items-center justify-center transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {(!isCloudConnected || user?.id.startsWith('demo-')) && (
            <button
              type="button"
              onClick={() => {
                const nextRole = isOwner ? 'supervisor' : 'owner';
                loginDemo(nextRole);
                if (nextRole === 'supervisor' && (activeTab === 'settings' || activeTab === 'reports')) {
                  handleNavClick('daily');
                }
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-[#f6f7f6] hover:bg-[#eaf6d3] text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <Repeat className="w-3.5 h-3.5 text-[#67b824]" />
              {isOwner ? t(lang, 'පාලක දසුන', 'Supervisor View') : t(lang, 'හිමිකරු දසුන', 'Owner View')}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen min-w-0">
        <MobileInstallBanner lang={lang} />

        {/* Airy Minimalist Light Header (Reference Screen 1 Style) */}
        <header className="no-print sticky top-0 z-20 bg-[#f6f7f6]/92 backdrop-blur-md px-4 sm:px-6 pt-safe pb-2.5">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 pt-1">
            {/* Left Circular Avatar + Greeting + Estate Name */}
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/app-logo.png"
                alt="Rubber Estate"
                onClick={() => handleNavClick('dashboard')}
                className="w-10 h-10 rounded-full object-cover shadow-xs shrink-0 cursor-pointer ring-2 ring-white"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-slate-400 leading-tight">
                  {greeting}
                </div>
                <h2 className="text-[15px] font-extrabold text-[#141a15] truncate leading-tight">
                  {db.settings.estateName}
                </h2>
              </div>
            </div>

            {/* Right Clean White Circular Action Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              {(!isCloudConnected || user?.id.startsWith('demo-')) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextRole = isOwner ? 'supervisor' : 'owner';
                    loginDemo(nextRole);
                    if (nextRole === 'supervisor' && (activeTab === 'settings' || activeTab === 'reports')) {
                      handleNavClick('daily');
                    }
                  }}
                  title={t(lang, 'දසුන මාරු කරන්න', 'Switch Role')}
                  className="lg:hidden h-9 px-2.5 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Repeat className="w-3.5 h-3.5 text-[#72c42a]" />
                  <span>{isOwner ? t(lang, 'පාලක', 'Sup') : t(lang, 'හිමි', 'Own')}</span>
                </button>
              )}

              {/* Language Circle Toggle */}
              <button
                type="button"
                onClick={() => setLang(lang === 'si' ? 'en' : 'si')}
                title={t(lang, 'භාෂාව මාරු කරන්න', 'Switch Language')}
                className="h-9 px-3 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-[11px] font-extrabold text-[#141a15] hover:bg-[#eaf6d3] transition cursor-pointer"
              >
                {lang === 'si' ? 'EN' : 'සිං'}
              </button>

              {/* Wallet / Scrap & Expenses Quick Circle on Mobile */}
              <button
                type="button"
                onClick={() => handleNavClick('scrap_expenses')}
                title={t(lang, 'ඔට්ටපාලු සහ වියදම්', 'Scrap & Expenses')}
                className={`lg:hidden w-9 h-9 rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.04)] flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'scrap_expenses'
                    ? 'bg-[#92df3c] text-[#141a15]'
                    : 'bg-white text-slate-600'
                }`}
              >
                <Wallet className="w-4 h-4" />
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleNavClick('settings')}
                  title={t(lang, 'සැකසුම්', 'Settings')}
                  className={`lg:hidden w-9 h-9 rounded-full shadow-[0_2px_10px_rgba(0,0,0,0.04)] flex items-center justify-center transition cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-[#92df3c] text-[#141a15]'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={logout}
                title={t(lang, 'ඉවත් වන්න', 'Logout')}
                className="lg:hidden w-9 h-9 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.04)] text-slate-500 hover:text-rose-600 flex items-center justify-center transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Scroll Canvas */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-2 pb-28 lg:pb-8 min-w-0">
          {children}
        </main>
      </div>

      {/* Minimalist White Bottom Bar + Elevated Lime Center FAB (Reference Screen 1 Exact Style!) */}
      <nav
        className="no-print lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.04)]"
        style={{ paddingBottom: 'max(0.45rem, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-end px-2 pt-1.5">
          {/* Left 1: Home */}
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className={`flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer transition ${
              activeTab === 'dashboard' ? 'text-[#141a15] font-extrabold' : 'text-slate-400 font-medium'
            }`}
          >
            <Home className={`w-5 h-5 ${activeTab === 'dashboard' ? 'text-[#67b824]' : ''}`} />
            <span className="text-[10px] leading-tight">{t(lang, 'පුවරුව', 'Home')}</span>
          </button>

          {/* Left 2: Reports (Owner) or Scrap/Costs (Supervisor) */}
          <button
            type="button"
            onClick={() => handleNavClick(isOwner ? 'reports' : 'scrap_expenses')}
            className={`flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer transition ${
              activeTab === (isOwner ? 'reports' : 'scrap_expenses')
                ? 'text-[#141a15] font-extrabold'
                : 'text-slate-400 font-medium'
            }`}
          >
            {isOwner ? (
              <BarChart3
                className={`w-5 h-5 ${activeTab === 'reports' ? 'text-[#67b824]' : ''}`}
              />
            ) : (
              <Wallet
                className={`w-5 h-5 ${activeTab === 'scrap_expenses' ? 'text-[#67b824]' : ''}`}
              />
            )}
            <span className="text-[10px] leading-tight">
              {isOwner ? t(lang, 'වාර්තා', 'Stats') : t(lang, 'වියදම්', 'Costs')}
            </span>
          </button>

          {/* CENTER ELEVATED LIME CIRCLE FAB: Daily Latex Entry */}
          <div className="flex flex-col items-center justify-center -mt-6">
            <button
              type="button"
              onClick={() => handleNavClick('daily')}
              aria-label={t(lang, 'දෛනික කිරි සටහන්', 'Daily Latex')}
              className={`w-14 h-14 rounded-full flex items-center justify-center shadow-[0_8px_22px_rgba(146,223,60,0.48)] transition active:scale-95 cursor-pointer border-4 border-[#f6f7f6] ${
                activeTab === 'daily'
                  ? 'bg-[#141a15] text-[#92df3c]'
                  : 'bg-[#92df3c] text-[#141a15]'
              }`}
            >
              {activeTab === 'daily' ? <Droplets className="w-6 h-6" /> : <Plus className="w-7 h-7 stroke-[2.5]" />}
            </button>
          </div>

          {/* Right 1: Lorry */}
          <button
            type="button"
            onClick={() => handleNavClick('lorry')}
            className={`flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer transition ${
              activeTab === 'lorry' ? 'text-[#141a15] font-extrabold' : 'text-slate-400 font-medium'
            }`}
          >
            <Truck className={`w-5 h-5 ${activeTab === 'lorry' ? 'text-[#67b824]' : ''}`} />
            <span className="text-[10px] leading-tight">{t(lang, 'ලොරිය', 'Lorry')}</span>
          </button>

          {/* Right 2: Workers & Payroll */}
          <button
            type="button"
            onClick={() => handleNavClick('workers')}
            className={`flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer transition ${
              activeTab === 'workers' ? 'text-[#141a15] font-extrabold' : 'text-slate-400 font-medium'
            }`}
          >
            <Users className={`w-5 h-5 ${activeTab === 'workers' ? 'text-[#67b824]' : ''}`} />
            <span className="text-[10px] leading-tight">{t(lang, 'වැටුප්', 'Payroll')}</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
