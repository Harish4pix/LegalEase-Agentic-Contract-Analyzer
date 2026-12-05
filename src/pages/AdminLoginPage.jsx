import { useLocale } from '../i18n.jsx'
import { useEffect, useState } from 'react'
import { ArrowRight, LockKeyhole, Scale, ShieldCheck } from 'lucide-react'

export default function AdminLoginPage({ navigate }) { const { t } = useLocale();
  const [email, setEmail] = useState('admin@legalease.local')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { if (sessionStorage.getItem('legalease_admin_token')) navigate('/admin') }, [navigate])

  async function login(event) {
    event.preventDefault(); setLoading(true); setError('')
    try {
      const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || "Unable to sign in.")
      sessionStorage.setItem('legalease_admin_token', data.token)
      sessionStorage.setItem('legalease_admin_email', data.admin.email)
      navigate('/admin')
    } catch (requestError) { setError(requestError.message) } finally { setLoading(false) }
  }

  return <main className="admin-login-page"><section className="login-value"><span className="admin-eyebrow">{t("LEGAL OPERATIONS WORKSPACE")}</span><h1>{t("One view of every contract, risk and review.")}</h1><p>{t("Securely manage the firm’s contract portfolio while the public analyzer continues to work independently.")}</p><div className="login-benefits"><span><ShieldCheck /> {t("Protected firm workspace")}</span><span><Scale /> {t("Human review over AI findings")}</span></div></section><section className="login-card"><div className="login-icon"><LockKeyhole /></div><span className="step-label">{t("ADMIN ACCESS")}</span><h2>{t("Sign in to your firm")}</h2><p>{t("Use the administrator credentials configured on the server.")}</p><form onSubmit={login}><label>{t("Email address")}<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>{t("Password")}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={t("Enter password")} required /></label>{error && <div className="admin-error">{t(error)}</div>}<button disabled={loading}>{loading ? t("Signing in…") : <>{t("Secure sign in")} <ArrowRight size={17} /></>}</button></form><small>{t("Authorized firm personnel only. Activity is recorded.")}</small></section></main>
}
