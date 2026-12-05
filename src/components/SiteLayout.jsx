import { useLocale } from '../i18n.jsx'
import { useState } from 'react'
import { ArrowUpRight, LockKeyhole, Menu, Scale, X } from 'lucide-react'

const NAV_ITEMS = [['/', 'Home'], ['/analyzer', 'Analyzer'], ['/how-it-works', 'How it works'], ['/solutions', 'Solutions'], ['/security', 'Security']]

export function AppLink({ to, navigate, className = '', children, onClick }) {
  return <a href={to} className={className} onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onClick?.(); navigate(to) }}>{children}</a>
}

export default function SiteLayout({ pathname, navigate, children }) { const { t, language, changeLanguage } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="header-inner">
          <AppLink to="/" navigate={navigate} className="site-brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-sun"><Scale size={21} /></span>
            <span className="brand-word">LEGAL<span>EASE</span><small>{t("AI CONTRACT INTELLIGENCE")}</small></span>
          </AppLink>
          <nav className={`site-nav ${menuOpen ? 'open' : ''}`} aria-label={t("Main navigation")}>
            {NAV_ITEMS.map(([path, label]) => <AppLink key={path} to={path} navigate={navigate} onClick={() => setMenuOpen(false)} className={pathname === path ? 'active' : ''}>{t(label)}</AppLink>)}
            <AppLink to="/analyzer" navigate={navigate} onClick={() => setMenuOpen(false)} className="nav-cta mobile-only">{t("Analyze now")} <ArrowUpRight size={17} /></AppLink>
            <AppLink to="/admin/login" navigate={navigate} onClick={() => setMenuOpen(false)} className="admin-link mobile-only"><LockKeyhole size={15} /> {t("Admin login")}</AppLink>
          </nav>
          <div className="header-actions"><label className="language-picker"><span className="sr-only">{t("Language")}</span><select aria-label={t("Language")} value={language} onChange={(event) => changeLanguage(event.target.value)}><option value="en" lang="en">English</option><option value="mr" lang="mr">मराठी</option><option value="hi" lang="hi">हिन्दी</option></select></label><AppLink to="/admin/login" navigate={navigate} className="admin-link desktop-cta"><LockKeyhole size={15} /> {t("Admin")}</AppLink><AppLink to="/analyzer" navigate={navigate} className="nav-cta desktop-cta">{t("Analyze now")} <ArrowUpRight size={17} /></AppLink></div>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t("Toggle navigation")}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>
      {children}
      {!pathname.startsWith('/admin') && <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand-block"><div className="site-brand inverted"><span className="brand-sun"><Scale size={21} /></span><span className="brand-word">LEGAL<span>EASE</span><small>{t("AI CONTRACT INTELLIGENCE")}</small></span></div><p>{t("Agentic AI that turns dense contract language into clear risk findings and practical next steps.")}</p></div>
          <div className="footer-links"><div><strong>{t("Product")}</strong><AppLink to="/analyzer" navigate={navigate}>{t("Contract analyzer")}</AppLink><AppLink to="/how-it-works" navigate={navigate}>{t("Agent workflow")}</AppLink><AppLink to="/solutions" navigate={navigate}>{t("Contract types")}</AppLink></div><div><strong>{t("Trust")}</strong><AppLink to="/security" navigate={navigate}>{t("Security")}</AppLink><span>{t("Private local mode")}</span><span>{t("Responsible AI")}</span></div></div>
        </div>
        <div className="footer-bottom"><span>{t("© 2026 LegalEase. Built for informed contract review.")}</span><span>{t("Informational analysis, not legal advice.")}</span></div>
      </footer>}
    </div>
  )
}
