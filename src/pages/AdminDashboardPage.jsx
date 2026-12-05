import { useLocale } from '../i18n.jsx'
import { useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, BarChart3, Bell, BriefcaseBusiness, CheckCircle2, ChevronRight, CircleGauge, Clock3, Download, FileText, LayoutDashboard, LogOut, Plus, Search, ShieldCheck, Users } from 'lucide-react'

const TABS = [['overview', LayoutDashboard, 'Overview'], ['contracts', FileText, 'Contracts'], ['clients', BriefcaseBusiness, 'Clients'], ['team', Users, 'Team'], ['analytics', BarChart3, 'Analytics'], ['audit', Activity, 'Audit log']]
const labels = { pending: 'Pending', under_review: 'Under review', approved: 'Approved', rejected: 'Rejected', archived: 'Archived' }

export default function AdminDashboardPage({ navigate }) { const { t, language } = useLocale();
  const [tab, setTab] = useState('overview')
  const [dashboard, setDashboard] = useState(null)
  const [contracts, setContracts] = useState([])
  const [clients, setClients] = useState([])
  const [team, setTeam] = useState([])
  const [audit, setAudit] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const token = sessionStorage.getItem('legalease_admin_token')

  async function request(path, options = {}) {
    const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers } })
    if (response.status === 401) { sessionStorage.removeItem('legalease_admin_token'); navigate('/admin/login'); throw new Error("Your session expired.") }
    const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Request failed."); return data
  }
  async function load() {
    try { const [d, c, cl, t, a] = await Promise.all(['/api/admin/dashboard','/api/admin/contracts','/api/admin/clients','/api/admin/team','/api/admin/audit'].map((path) => request(path))); setDashboard(d); setContracts(c); setClients(cl); setTeam(t); setAudit(a) } catch (e) { setError(e.message) }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { if (!token) navigate('/admin/login'); else load() }, 0)
    return () => window.clearTimeout(timer)
    // The initial session check intentionally runs once for this route.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function updateContract(id, changes) { await request(`/api/admin/contracts/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }); await load() }
  async function add(kind) {
    const name = window.prompt(t(kind === 'clients' ? 'Enter client/company name:' : 'Enter team member name:')); if (!name) return
    const email = window.prompt(t("Email address (optional):")) || ''
    await request(`/api/admin/${kind}`, { method: 'POST', body: JSON.stringify({ name, email, role: kind === 'team' ? 'Legal Reviewer' : 'Client' }) }); await load()
  }
  function logout() { sessionStorage.removeItem('legalease_admin_token'); navigate('/admin/login') }
  const filtered = useMemo(() => contracts.filter((c) => `${c.filename} ${c.client} ${c.reviewer}`.toLowerCase().includes(search.toLowerCase())), [contracts, search])
  if (!dashboard) return <main className="admin-loading"><CircleGauge /><h2>{t("Loading legal operations workspace")}</h2>{error && <p>{t(error)}</p>}</main>

  return <main className="admin-shell"><aside className="admin-sidebar"><div className="admin-firm"><span>LE</span><div><strong>LegalEase</strong><small>{t("LEGAL OPERATIONS")}</small></div></div><nav>{TABS.map(([id, Icon, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={18} />{t(label)}{id === 'contracts' && <small>{contracts.length}</small>}</button>)}</nav><div className="admin-sidebar-foot"><div><span className="admin-avatar">A</span><p><strong>{t("Firm Admin")}</strong><small>{sessionStorage.getItem('legalease_admin_email')}</small></p></div><button onClick={logout} aria-label={t("Log out")}><LogOut size={18} /></button></div></aside><section className="admin-main"><header className="admin-topbar"><div><span className="step-label">{t("FIRM ADMINISTRATION")}</span><h1>{t(TABS.find(([id]) => id === tab)?.[2])}</h1></div><div><button className="notification-button" aria-label={t("Notifications")}><Bell size={18} />{dashboard.alerts.length > 0 && <span>{dashboard.alerts.length}</span>}</button><button className="admin-primary" onClick={() => navigate('/analyzer')}>{t("Analyze contract")} <ChevronRight size={17} /></button></div></header>{error && <div className="admin-error">{t(error)}</div>}
    {tab === 'overview' && <><div className="admin-metrics"><Metric icon={FileText} label={t("Total contracts")} value={dashboard.total} note={t("All analyzed records")}/><Metric icon={AlertTriangle} label={t("High risk")} value={dashboard.risks.high} note={t("Requires priority review")} tone="danger"/><Metric icon={Clock3} label={t("Pending review")} value={dashboard.status.pending + dashboard.status.under_review} note={t("Awaiting legal action")} tone="warning"/><Metric icon={CheckCircle2} label={t("Approved")} value={dashboard.status.approved} note={t("Completed reviews")} tone="success"/></div><div className="admin-grid"><section className="admin-panel wide"><PanelHead title={t("Recent contracts")} action={() => setTab('contracts')} actionLabel={t("View all")}/><ContractTable contracts={dashboard.recent} onUpdate={updateContract} compact /></section><section className="admin-panel"><PanelHead title={t("Risk portfolio")}/><RiskBars risks={dashboard.risks} total={dashboard.total}/><div className="average-risk"><CircleGauge /><span><small>{t("AVERAGE RISK SCORE")}</small><strong>{dashboard.average_risk}/100</strong></span></div></section><section className="admin-panel"><PanelHead title={t("Review progress")}/><StatusList status={dashboard.status}/></section><section className="admin-panel wide"><PanelHead title={t("Renewal & expiry alerts")}/><Alerts alerts={dashboard.alerts}/></section></div></>}
    {tab === 'contracts' && <section className="admin-panel full"><div className="contract-controls"><PanelHead title={t("Contract register")}/><label><Search size={17}/><input placeholder={t("Search contracts, clients or reviewers")} value={search} onChange={(e) => setSearch(e.target.value)}/></label></div><ContractTable contracts={filtered} onUpdate={updateContract}/></section>}
    {(tab === 'clients' || tab === 'team') && <section className="admin-panel full"><PanelHead title={tab === 'clients' ? t("Client directory") : t("Legal team")} action={() => add(tab)} actionLabel={tab === 'clients' ? t("Add client") : t("Add member")} icon={Plus}/><Directory items={tab === 'clients' ? clients : team} empty={tab === 'clients' ? t("No clients added yet.") : t("No team members added yet.")}/></section>}
    {tab === 'analytics' && <div className="admin-grid"><section className="admin-panel"><PanelHead title={t("Risk distribution")}/><RiskBars risks={dashboard.risks} total={dashboard.total}/></section><section className="admin-panel"><PanelHead title={t("Review status")}/><StatusList status={dashboard.status}/></section><section className="admin-panel wide analytics-callout"><BarChart3/><div><span className="step-label">{t("PORTFOLIO INSIGHT")}</span><h2>{dashboard.risks.high ? t(dashboard.risks.high === 1 ? '{{count}} high-risk contract needs attention.' : '{{count}} high-risk contracts need attention.', {count: dashboard.risks.high}) : t("No high-risk contracts currently require attention.")}</h2><p>{t("The portfolio average is")} {dashboard.average_risk}{t("/100 across")} {dashboard.total} {t("analyzed contracts.")}</p></div></section></div>}
    {tab === 'audit' && <section className="admin-panel full"><PanelHead title={t("Activity and audit history")}/><div className="audit-list">{audit.length ? audit.map((item, index) => <article key={`${item.timestamp}-${index}`}><span><ShieldCheck size={16}/></span><div><strong>{t(item.action)}</strong><p>{item.actor}</p></div><time>{new Date(item.timestamp).toLocaleString(language)}</time></article>) : <Empty text={t("No administrative activity recorded yet.")}/>}</div></section>}
  </section></main>
}

function Metric({ icon: Icon, label, value, note, tone='' }) { return <article className={`admin-metric ${tone}`}><span><Icon /></span><div><small>{label}</small><strong>{value}</strong><p>{note}</p></div></article> }
function PanelHead({ title, action, actionLabel, icon: Icon }) { return <div className="panel-head"><h2>{title}</h2>{action && <button onClick={action}>{Icon && <Icon size={15}/>} {actionLabel}</button>}</div> }
function ContractTable({ contracts, onUpdate, compact=false }) { const { t, language } = useLocale();  return <div className="contract-table-wrap">{contracts.length ? <table className="contract-table"><thead><tr><th>{t("Contract")}</th><th>{t("Risk")}</th>{!compact && <th>{t("Client")}</th>}<th>{t("Reviewer")}</th><th>{t("Status")}</th><th>{t("Report")}</th></tr></thead><tbody>{contracts.map((c) => <tr key={c.contract_id}><td><strong>{c.filename}</strong><small>{c.contract_type} · {new Date(c.created_at).toLocaleDateString(language)}</small></td><td><span className={`table-risk ${c.risk_level}`}>{c.risk_score}</span></td>{!compact && <td><input value={c.client === 'Unassigned' ? '' : c.client} placeholder={t("Assign client")} onChange={(e) => onUpdate(c.contract_id,{client:e.target.value})}/></td>}<td><input value={c.reviewer === 'Unassigned' ? '' : c.reviewer} placeholder={t("Assign reviewer")} onChange={(e) => onUpdate(c.contract_id,{reviewer:e.target.value})}/></td><td><select value={c.status} onChange={(e) => onUpdate(c.contract_id,{status:e.target.value})}>{Object.entries(labels).map(([v,l]) => <option value={v} key={v}>{t(l)}</option>)}</select></td><td><a href={`/api/analyses/${c.contract_id}/report`} aria-label={t("Download report")}><Download size={17}/></a></td></tr>)}</tbody></table> : <Empty text={t("Analyze a contract to create the first firm record.")}/>}</div> }
function RiskBars({ risks, total }) { const { t } = useLocale();  return <div className="risk-bars">{['high','medium','low'].map((level) => <div key={level}><p><span>{t(level)} {t("risk")}</span><strong>{risks[level]}</strong></p><i><span className={level} style={{width:`${total ? Math.max(5,risks[level]/total*100) : 0}%`}}/></i></div>)}</div> }
function StatusList({ status }) { const { t } = useLocale();  const total=Object.values(status).reduce((a,b)=>a+b,0); return <div className="status-list">{Object.entries(status).filter(([k])=>k!=='archived').map(([key,value]) => <div key={key}><span className={`status-dot ${key}`}/><p>{t(labels[key])}<small>{total ? Math.round(value/total*100) : 0}{t("% of portfolio")}</small></p><strong>{value}</strong></div>)}</div> }
function Alerts({ alerts }) { const { t } = useLocale();  return alerts.length ? <div className="alert-list">{alerts.map(a=><article key={a.contract_id}><Bell/><div><strong>{a.filename}</strong><p>{t("Renewal or expiry date:")} {a.expiry_date}</p></div><span>{a.reviewer === "Unassigned" ? t("Unassigned") : a.reviewer}</span></article>)}</div> : <Empty text={t("No upcoming renewal or expiry dates. Add dates from contract tracking to receive alerts.")}/> }
function Directory({ items, empty }) { const { t } = useLocale();  return items.length ? <div className="directory-grid">{items.map(item=><article key={item.id}><span>{item.name.charAt(0).toUpperCase()}</span><div><strong>{item.name}</strong><p>{item.email || t("No email provided")}</p><small>{t(item.role)}</small></div></article>)}</div> : <Empty text={empty}/> }
function Empty({ text }) { const { t } = useLocale();  return <div className="admin-empty"><ShieldCheck/><h3>{t("Nothing to show yet")}</h3><p>{text}</p></div> }
