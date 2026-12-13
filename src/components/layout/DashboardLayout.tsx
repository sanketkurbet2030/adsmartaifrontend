import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Building2,
  Calculator,
  FileText,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Megaphone,
  Menu,
  Search,
  Settings,
  TrendingUp,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { DateRangePreset } from '../../types';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/brands', label: 'Brand Profiles', icon: Building2 },
  { to: '/dashboard/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/dashboard/upload', label: 'Upload Reports', icon: UploadCloud },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/dashboard/alerts', label: 'Issues & Alerts', icon: AlertTriangle },
  { to: '/dashboard/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/dashboard/budget', label: 'Budget Planner', icon: Calculator },
  { to: '/dashboard/forecasting', label: 'Financial Forecast', icon: TrendingUp },
  { to: '/dashboard/reports', label: 'Reports', icon: FileText },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, userProfile, isDemoMode, signOutAll } = useAuth();
  const {
    brands,
    selectedBrandId,
    setSelectedBrandId,
    dateRange,
    setDateRange,
    searchQuery,
    setSearchQuery,
    alerts,
    recommendations,
    themePreference,
    dataError,
  } = useWorkspace();

  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const openAlerts = alerts.filter((a) => a.status === 'open');
  const pendingRecs = recommendations.filter((r) => r.status === 'pending');

  const handleLogout = async () => {
    setProfileOpen(false);
    await signOutAll();
    navigate('/');
  };

  const bgMain = themePreference === 'slate' ? 'bg-[#12191E]' : 'bg-[#101713]';
  const bgSidebar = themePreference === 'slate' ? 'bg-[#162026]' : 'bg-[#131C17]';

  const sidebarContent = (
    <div className={`flex flex-col h-full ${bgSidebar} border-r border-[#1E3027]`}>
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E3027]">
        <Link to="/" className="font-display text-base font-bold tracking-tight text-[#F2F3EF]">
          ADSMART AI
        </Link>
        <button
          type="button"
          className="lg:hidden p-1.5 text-[#A5B0A8] hover:text-[#F2F3EF]"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badgeCount =
            item.to === '/dashboard/alerts'
              ? openAlerts.length
              : item.to === '/dashboard/recommendations'
                ? pendingRecs.length
                : 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1E3027] text-[#F2F3EF] border border-[#2D4538]'
                    : 'text-[#A5B0A8] hover:text-[#F2F3EF] hover:bg-[#17231D]'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {badgeCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#D5B77A]">
                  {badgeCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1E3027] text-xs text-[#A5B0A8] space-y-2">
        <p className="font-medium text-[#F2F3EF]">
          {isDemoMode ? 'Demo Mode Active' : userProfile?.displayName || user?.email || 'Authenticated'}
        </p>
        <p className="truncate">
          {isDemoMode
            ? 'Sample business data isolated from Firebase'
            : user?.email || 'Firebase Cloud Firestore'}
        </p>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${bgMain} text-[#F2F3EF] flex`}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#101713]/95 border-b border-[#1E3027] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#A5B0A8] hover:text-[#F2F3EF] rounded-lg border border-[#24362C]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Brand Selector */}
            <div className="flex items-center gap-2">
              <label htmlFor="brand-select" className="sr-only">
                Select Brand
              </label>
              <select
                id="brand-select"
                value={selectedBrandId}
                onChange={(e) => setSelectedBrandId(e.target.value)}
                className="bg-[#17231D] border border-[#2A3F33] text-sm text-[#F2F3EF] rounded-lg px-3 py-1.5 max-w-[190px] sm:max-w-[240px] truncate focus:outline-none focus:border-[#16A34A]"
              >
                {brands.length === 0 ? (
                  <option value="">No Brands Configured</option>
                ) : (
                  brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.businessName}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Date Range Selector */}
            <div className="hidden sm:flex items-center gap-1 p-1 bg-[#17231D] border border-[#24362C] rounded-lg">
              {(['7d', '30d', '90d', 'all'] as DateRangePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDateRange(preset)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    dateRange === preset
                      ? 'bg-[#1E3027] text-[#F2F3EF]'
                      : 'text-[#A5B0A8] hover:text-[#F2F3EF]'
                  }`}
                >
                  {preset === 'all' ? 'All Dates' : preset.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Global Search */}
            <div className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-[#A5B0A8] absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search campaigns..."
                aria-label="Search campaigns"
                className="w-48 lg:w-60 pl-8 pr-3 py-1.5 text-xs bg-[#17231D] border border-[#24362C] rounded-lg text-[#F2F3EF] placeholder-[#6F7B73] focus:outline-none focus:border-[#16A34A]"
              />
            </div>

            {/* Notification Centre */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-lg bg-[#17231D] border border-[#24362C] text-[#A5B0A8] hover:text-[#F2F3EF] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {openAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D5B77A] text-[#101713] font-mono text-[10px] font-bold flex items-center justify-center">
                    {openAlerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-[#17231D] border border-[#2A3F33] rounded-xl shadow-2xl p-4 z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-[#24362C]">
                    <span className="text-xs font-semibold text-[#F2F3EF]">
                      Notification Centre
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#A5B0A8] hover:text-[#F2F3EF]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto">
                    {openAlerts.length === 0 && pendingRecs.length === 0 ? (
                      <p className="text-xs text-[#A5B0A8] py-2">
                        No open alerts or pending recommendations.
                      </p>
                    ) : (
                      <>
                        {openAlerts.slice(0, 4).map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/dashboard/alerts');
                            }}
                            className="w-full text-left p-2.5 rounded-lg bg-[#101713] border border-[#24362C] hover:border-[#D5B77A]/50 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#F2F3EF] truncate">
                              {a.campaignName}
                            </p>
                            <p className="text-[11px] text-[#A5B0A8] mt-0.5 truncate">
                              {a.ruleName} · {a.observedValue}
                            </p>
                          </button>
                        ))}
                        {pendingRecs.slice(0, 2).map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate('/dashboard/recommendations');
                            }}
                            className="w-full text-left p-2.5 rounded-lg bg-[#101713] border border-[#24362C] hover:border-[#16A34A]/60 transition-colors"
                          >
                            <p className="text-xs font-medium text-[#D5B77A] truncate">
                              Review Recommendation: {r.campaignName}
                            </p>
                            <p className="text-[11px] text-[#A5B0A8] mt-0.5 truncate">
                              {r.issueIdentified}
                            </p>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#17231D] border border-[#24362C] text-xs font-medium text-[#F2F3EF] hover:bg-[#1E3027] transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#D5B77A]" />
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {isDemoMode
                    ? 'Demo Explorer'
                    : userProfile?.displayName || user?.email || 'Account'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#17231D] border border-[#2A3F33] rounded-xl shadow-2xl p-2 z-40">
                  <div className="px-3 py-2 border-b border-[#24362C]">
                    <p className="text-xs font-semibold text-[#F2F3EF] truncate">
                      {isDemoMode ? 'Sample Demo Mode' : userProfile?.displayName || 'Workspace User'}
                    </p>
                    <p className="text-[11px] text-[#A5B0A8] truncate">
                      {isDemoMode ? 'Isolated sample records' : user?.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/dashboard/settings');
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[#F2F3EF] hover:bg-[#1E3027] rounded-lg mt-1 flex items-center gap-2"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-xs text-rose-300 hover:bg-[#1E3027] rounded-lg flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Demo Mode Banner */}
        {isDemoMode && (
          <div className="bg-[#17231D] border-b border-[#D5B77A]/30 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#D5B77A]">
              <span className="font-mono font-semibold uppercase tracking-wider">Demo Mode</span>
              <span className="text-[#A5B0A8]">
                Viewing isolated sample data for Veloce Athletics India & Aurelia Botanicals.
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/register"
                className="font-semibold text-[#F2F3EF] hover:text-[#10B981] transition-colors whitespace-nowrap"
              >
                Create Real Account
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-[#A5B0A8] hover:text-[#F2F3EF] whitespace-nowrap"
              >
                Exit Demo
              </button>
            </div>
          </div>
        )}

        {/* Firestore Data Error Banner */}
        {dataError && (
          <div className="bg-rose-950/60 border-b border-rose-800/60 px-6 py-3 text-xs text-rose-200">
            Workspace notice: {dataError}
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
