import { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Menu,
  ShieldCheck,
  Sliders,
  TrendingUp,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const HeroChannelSculpture3D = lazy(
  () => import('../../components/3d/HeroChannelSculpture3D'),
);

export default function LandingPage() {
  const { user, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleExploreDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#101713] text-[#F2F3EF]">
      {/* Top Navigation — Clean 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#101713]/95 border-b border-[#1E3027]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#F2F3EF] whitespace-nowrap shrink-0"
          >
            ADSMART AI
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A5B0A8]">
            <a
              href="#product"
              className="hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              Product
            </a>
            <a
              href="#features"
              className="hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#analytics"
              className="hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
            <a
              href="#solutions"
              className="hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              Solutions
            </a>
            <a
              href="#about"
              className="hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            <Link
              to={user ? '/dashboard' : '/login'}
              className="text-sm font-medium text-[#A5B0A8] hover:text-[#F2F3EF] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Workspace' : 'Login'}
            </Link>
            <Link
              to={user ? '/dashboard' : '/register'}
              className="px-4 py-2 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden p-2 text-[#A5B0A8] hover:text-[#F2F3EF]"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#1E3027] bg-[#101713] px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm text-[#A5B0A8]">
              <a href="#product" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Product
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#analytics" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Analytics
              </a>
              <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Solutions
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                About
              </a>
            </div>
            <div className="pt-2 border-t border-[#1E3027] flex items-center gap-3">
              <Link
                to="/login"
                className="px-4 py-2 text-sm border border-[#24362C] rounded-lg text-[#F2F3EF]"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold bg-[#16A34A] text-white rounded-lg"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#D5B77A] mb-4">
              ADSMART AI · Marketing Intelligence & Growth
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight leading-[1.08] text-[#F2F3EF] text-balance">
              Turn Advertising Data Into Smarter Business Decisions.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#A5B0A8] leading-relaxed max-w-xl">
              One intelligent workspace to analyse campaigns, optimise advertising budgets and
              understand your business growth.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors whitespace-nowrap"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleExploreDemo}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold border border-[#2D4538] hover:bg-[#17231D] text-[#F2F3EF] rounded-lg transition-colors whitespace-nowrap"
              >
                Explore Platform
              </button>
            </div>
            <div className="mt-10 pt-6 border-t border-[#1E3027] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A5B0A8]">
              <span>Google Ads · Instagram Ads · Facebook Ads</span>
              <span aria-hidden="true">·</span>
              <span>CSV & XLSX Validation</span>
              <span aria-hidden="true">·</span>
              <span>Human-Reviewed Recommendations</span>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[390px] lg:h-[460px]">
            <Suspense
              fallback={
                <div className="w-full h-full rounded-xl bg-[#17231D] border border-[#24362C] flex items-center justify-center text-sm text-[#A5B0A8]">
                  Loading 3D Topology
                </div>
              }
            >
              <HeroChannelSculpture3D />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 1. Platform Overview */}
      <section id="product" className="border-t border-[#1E3027] bg-[#131C17]">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
              01. Platform Overview
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#F2F3EF]">
              Unified Campaign Telemetry & Business Unit Economics
            </h2>
            <p className="mt-4 text-[#A5B0A8] leading-relaxed">
              Growing businesses juggle spreadsheets across search, social, and video ad
              managers while tracking operating costs in separate ledgers. ADSMART AI brings
              campaign attribution, anomaly detection, budget allocation, and financial P&L into a
              single multi-brand workspace.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25 }}
              className="bg-[#17231D] border border-[#24362C] rounded-xl p-6"
            >
              <UploadCloud className="w-5 h-5 text-[#D5B77A]" />
              <h3 className="mt-4 text-lg font-semibold text-[#F2F3EF]">
                Validated Multi-Channel Ingestion
              </h3>
              <p className="mt-2 text-sm text-[#A5B0A8] leading-relaxed">
                Upload CSV or XLSX ad exports with column mapping, missing-field detection, and
                inline cell correction before committing to Firestore.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: 0.05 }}
              className="bg-[#17231D] border border-[#24362C] rounded-xl p-6"
            >
              <BarChart3 className="w-5 h-5 text-[#10B981]" />
              <h3 className="mt-4 text-lg font-semibold text-[#F2F3EF]">
                Deterministic KPI Computation
              </h3>
              <p className="mt-2 text-sm text-[#A5B0A8] leading-relaxed">
                Accurate CTR, CPC, Conversion Rate, CPA, and ROAS with zero-denominator safety
                and clear separation between attributed revenue and net profit.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: 0.1 }}
              className="bg-[#17231D] border border-[#24362C] rounded-xl p-6"
            >
              <ShieldCheck className="w-5 h-5 text-[#D5B77A]" />
              <h3 className="mt-4 text-lg font-semibold text-[#F2F3EF]">
                Human-Approved Decisions
              </h3>
              <p className="mt-2 text-sm text-[#A5B0A8] leading-relaxed">
                Transparent rule-based alerts and recommendations require explicit team review and
                never modify live advertising accounts automatically.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Campaign Analytics & 3. Intelligent Recommendations */}
      <section id="analytics" className="border-t border-[#1E3027]">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 bg-[#17231D] border border-[#24362C] rounded-xl p-8">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
              02. Campaign Analytics
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#F2F3EF]">
              Every Metric Calculated Safely & Transparently
            </h2>
            <p className="mt-3 text-sm text-[#A5B0A8] leading-relaxed">
              Compare campaign cohorts and ad platforms side by side. Filter by brand, date
              window, or search term without losing context.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 font-mono text-xs">
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="text-[#A5B0A8]">CTR Formula</p>
                <p className="mt-1 text-[#F2F3EF]">(Clicks / Impressions) × 100</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="text-[#A5B0A8]">CPA Formula</p>
                <p className="mt-1 text-[#F2F3EF]">Spend / Conversions</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="text-[#A5B0A8]">Conversion Rate</p>
                <p className="mt-1 text-[#F2F3EF]">(Conversions / Clicks) × 100</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="text-[#A5B0A8]">ROAS Definition</p>
                <p className="mt-1 text-[#D5B77A]">Attributed Revenue / Spend</p>
              </div>
            </div>
          </div>

          <div
            id="features"
            className="lg:col-span-6 bg-[#17231D] border border-[#24362C] rounded-xl p-8"
          >
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
              03. Intelligent Recommendations & Diagnostics
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#F2F3EF]">
              Threshold Alerts With Evidence & Review Trail
            </h2>
            <p className="mt-3 text-sm text-[#A5B0A8] leading-relaxed">
              Configure zero-conversion spend limits, target CPA, and target ROAS per brand.
              Every alert explains the exact detection rule, observed value, and recommended next
              action.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-[#F2F3EF]">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>Detects spend above threshold with zero conversions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>Flags CPA overruns and sub-target ROAS campaigns</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                <span>Accept, Reject, Save, or Mark as Reviewed with decision notes</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Budget Optimisation & 5. Financial Forecasting */}
      <section id="solutions" className="border-t border-[#1E3027] bg-[#131C17]">
        <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 border border-[#24362C] bg-[#17231D] rounded-xl p-8">
            <div className="flex items-center gap-2 text-[#D5B77A] text-xs font-mono uppercase tracking-[0.16em]">
              <Sliders className="w-4 h-4" />
              <span>04. Budget Optimisation</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#F2F3EF]">
              Diminishing-Returns Channel Allocation
            </h2>
            <p className="mt-3 text-sm text-[#A5B0A8] leading-relaxed">
              Define total monthly budget, channel minimums and maximums, and a ring-fenced
              testing reserve. Compare current vs proposed allocations with marginal return
              curves and 3D channel geometry.
            </p>
          </div>

          <div className="lg:col-span-6 border border-[#24362C] bg-[#17231D] rounded-xl p-8">
            <div className="flex items-center gap-2 text-[#10B981] text-xs font-mono uppercase tracking-[0.16em]">
              <TrendingUp className="w-4 h-4" />
              <span>05. Financial Forecasting</span>
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#F2F3EF]">
              Full P&L Scenarios Without Double-Counting Ad Spend
            </h2>
            <p className="mt-3 text-sm text-[#A5B0A8] leading-relaxed">
              Combine historical sales, product costs, salaries, packaging, shipping, rent, and
              advertising expenses. Model Optimistic, Baseline, and Conservative outlooks with
              Linear Regression and Random Forest service hooks.
            </p>
          </div>
        </div>
      </section>

      {/* 6. How It Works & 7. Platform Benefits */}
      <section id="about" className="border-t border-[#1E3027]">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
              06. How It Works
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold text-[#F2F3EF]">
              From Raw Ad Exports to Executive Reports in Four Steps
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Configure Brand Targets',
                body: 'Set business industry, preferred ad platforms, monthly budget, target CPA, and target ROAS.',
              },
              {
                step: '02',
                title: 'Upload & Validate Data',
                body: 'Import CSV or XLSX exports with interactive column mapping and missing-value validation.',
              },
              {
                step: '03',
                title: 'Review Issues & Insights',
                body: 'Inspect rule-triggered alerts and approve or reject recommendations with audit notes.',
              },
              {
                step: '04',
                title: 'Plan Budgets & Forecast P&L',
                body: 'Simulate channel reallocations, project year-end margins, and export CSV/PDF briefs.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-[#17231D] border border-[#24362C] rounded-xl p-6"
              >
                <span className="font-mono text-xs text-[#D5B77A]">{item.step}</span>
                <h3 className="mt-3 text-base font-semibold text-[#F2F3EF]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#A5B0A8] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>

          {/* 7. Platform Benefits */}
          <div className="mt-16 bg-[#17231D] border border-[#24362C] rounded-xl p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#D5B77A]">
                07. Platform Architecture & Benefits
              </p>
              <h3 className="mt-3 font-display text-2xl font-bold text-[#F2F3EF]">
                Built for Real-World Multi-Brand Operations & Service Modularity
              </h3>
              <p className="mt-3 text-sm text-[#A5B0A8] leading-relaxed">
                Secured with Firebase Authentication, user-isolated Cloud Firestore collections,
                and Firebase Storage—while cleanly decoupling analytics adapters for Java Spring
                Boot REST and Python FastAPI ML microservices.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="font-mono text-lg font-semibold text-[#F2F3EF] tabular-nums">
                  11
                </p>
                <p className="mt-1 text-xs text-[#A5B0A8]">Scoped Firestore Collections</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="font-mono text-lg font-semibold text-[#D5B77A] tabular-nums">
                  CSV / XLSX
                </p>
                <p className="mt-1 text-xs text-[#A5B0A8]">Client-Side Row Validation</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="font-mono text-lg font-semibold text-[#10B981] tabular-nums">
                  PDF & CSV
                </p>
                <p className="mt-1 text-xs text-[#A5B0A8]">Executive Report Exports</p>
              </div>
              <div className="p-4 rounded-lg bg-[#101713] border border-[#24362C]">
                <p className="font-mono text-lg font-semibold text-[#F2F3EF] tabular-nums">
                  Demo Mode
                </p>
                <p className="mt-1 text-xs text-[#A5B0A8]">Isolated Sample Workspace</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="border-t border-[#1E3027] bg-[#131C17]">
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F2F3EF] text-balance">
            Smarter Marketing. Measurable Growth. Better Decisions.
          </h2>
          <p className="mt-4 text-[#A5B0A8] max-w-2xl mx-auto">
            Create your workspace with Firebase Authentication or explore the full interactive
            platform immediately in Demo Mode.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="px-6 py-3 text-sm font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors"
            >
              Get Started Free
            </Link>
            <button
              type="button"
              onClick={handleExploreDemo}
              className="px-6 py-3 text-sm font-semibold border border-[#2D4538] hover:bg-[#17231D] text-[#F2F3EF] rounded-lg transition-colors"
            >
              Launch Demo Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* 9. Quiet Footer */}
      <footer className="border-t border-[#1E3027] bg-[#101713]">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#A5B0A8]">
          <div>
            <p className="font-display text-sm font-bold text-[#F2F3EF]">ADSMART AI</p>
            <p className="mt-1">Smarter Marketing. Measurable Growth. Better Decisions.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#product" className="hover:text-[#F2F3EF]">
              Product
            </a>
            <a href="#analytics" className="hover:text-[#F2F3EF]">
              Analytics
            </a>
            <a href="#solutions" className="hover:text-[#F2F3EF]">
              Forecasting
            </a>
            <Link to="/login" className="hover:text-[#F2F3EF]">
              Sign In
            </Link>
            <span>© {new Date().getFullYear()} ADSMART AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
