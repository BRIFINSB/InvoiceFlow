import Notifications from "./Notifications";
import SecurityDashboard from './SecurityDashboard';

import Analytics from "./Analytics";
import { Sun, Moon, LayoutDashboard, Files, ScanLine, ClipboardCheck, Wallet, BarChart3, ShieldAlert, History, Users, Settings, LogOut, Layers } from "lucide-react";
import UserManagement from "./UserManagement";
import Login from './Login';

type AuthUser = {
    token: string;
    username: string;
    fullName: string;
    role: string;
    expiresIn: number;
};

let authToken = '';
let sessionExpired = () => {};

async function apiFetch(url: string, options?: RequestInit) {
    if (!url.startsWith('/api/')) {
        throw Error('Invalid API URL');
    }

    const headers = new Headers(options?.headers);

    if (authToken) {
        headers.set('Authorization', 'Bearer ' + authToken);
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (response.status === 401) {
        sessionExpired();
        throw Error('Session expired. Please sign in again.');
    }

    return response;
}

function SecureApp() {
    const [user, setUser] = useState<AuthUser | null>(null);

    function logout() {
        authToken = '';
        setUser(null);
    }

    useEffect(() => {
        sessionExpired = logout;
        return () => {
            sessionExpired = () => {};
        };
    }, []);

    useEffect(() => {
        if (!user) return;

        const seconds = Number(user.expiresIn);

        if (!Number.isFinite(seconds) || seconds <= 0) {
            logout();
            return;
        }

        const timer = window.setTimeout(() => {
            logout();
            window.alert(
                'Your session has expired. Please sign in again.'
            );
        }, seconds * 1000);

        return () => window.clearTimeout(timer);
    }, [user]);

    function login(user: AuthUser) {
        authToken = user.token;
        setUser(user);
    }

    if (!user) {
        return <Login onLogin={login}/>;
    }

    return <App user={user} onLogout={logout}/>;
}

import React,{useState,useEffect} from 'react';import{createRoot}from'react-dom/client';import{BrowserRouter,NavLink,Routes,Route}from'react-router-dom';import './style.css';
type Invoice={invoiceId:string,companyName:string,amount:number,status:string,paymentStatus:string};const menuIcons=[LayoutDashboard,Files,ScanLine,ClipboardCheck,Wallet,BarChart3,ShieldAlert,History,Users,ShieldAlert,Settings];const menus=['Overview','All Invoices','Smart Capture','Approvals','Payments','Analytics','Risk Intelligence','Audit History','Employee Management','Security Monitoring','Settings'];const paths=['/','/invoices','/capture','/approvals','/payments','/analytics','/risks','/audit','/employees','/security','/settings'];const money=(n:number)=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'});

function SmartCapture({onSaved}:{onSaved:()=>Promise<void>}) {
    const [file,setFile]=useState<File|null>(null);
    const [id,setId]=useState('');
    const [company,setCompany]=useState('');
    const [amount,setAmount]=useState('');
    const [date,setDate]=useState('');
    const [raw,setRaw]=useState('');
    const [ready,setReady]=useState(false);
    const [busy,setBusy]=useState(false);
    const [message,setMessage]=useState('');

    async function extract(){
        if(!file||busy)return;
        setBusy(true);
        setReady(false);
        setMessage('Extracting invoice details...');
        try{
            const data=new FormData();
            data.append('file',file);
            const response=await apiFetch('/api/ocr/extract',{
                method:'POST',body:data
            });
            if(!response.ok)throw Error('OCR extraction failed');
            const result=await response.json();
            setId(result.invoiceId||'');
            setCompany(result.companyName||'');
            setAmount(result.amount||'');
            setDate(result.invoiceDate||'');
            setRaw(result.extractedText||'');
            setReady(true);
            setMessage('Extraction successful. Review details before saving.');
        }catch(e){
            setMessage(String(e));
        }finally{
            setBusy(false);
        }
    }

    async function save(e:React.FormEvent){
        e.preventDefault();
        if(busy||!ready)return;
        setBusy(true);
        try{
            const response=await apiFetch('/api/invoices',{
                method:'POST',
                headers:{'Content-Type':'application/json'},
                body:JSON.stringify({
                    invoiceId:id.trim(),
                    companyName:company.trim(),
                    amount:Number(amount)
                })
            });
            if(response.status===409)throw Error('Duplicate invoice detected');
            if(!response.ok)throw Error('Invoice save failed');
            setReady(false);
            setMessage('Invoice saved successfully!');
            await onSaved();
        }catch(e){
            setMessage(String(e));
        }finally{
            setBusy(false);
        }
    }

    return <div className="panel">
        <h2>Smart Invoice Upload</h2>
        <p>Upload PDF, PNG or JPG. Maximum 10 MB.</p>
        <input type="file" accept=".pdf,.png,.jpg,.jpeg"
            disabled={busy}
            onChange={e=>{
                setFile(e.target.files?.[0]||null);
                setReady(false);
                setMessage('');
            }}/>
        <button disabled={!file||busy} onClick={extract}>
            {busy?'Processing...':'Extract Invoice'}
        </button>
        <p role="status">{message}</p>

        {ready&&<form onSubmit={save}>
            <h2>Review Invoice Details</h2>
            <label>Invoice ID
                <input value={id} onChange={e=>setId(e.target.value)} required/>
            </label>
            <label>Company Name
                <input value={company} onChange={e=>setCompany(e.target.value)} required/>
            </label>
            <label>Amount (INR)
                <input type="number" min="0.01" step="0.01"
                    value={amount} onChange={e=>setAmount(e.target.value)} required/>
            </label>
            <label>Extracted Invoice Date
                <input value={date} readOnly/>
            </label>
            <p>Invoice date is displayed for reference only.</p>
            <details>
                <summary>View Extracted Text</summary>
                <pre style={{whiteSpace:'pre-wrap'}}>{raw}</pre>
            </details>
            <button disabled={busy}>Save Invoice</button>
        </form>}
    </div>
}


function RiskDashboard(){
    const [risks,setRisks]=useState<any[]>([]);
    const [error,setError]=useState('');
    const [loading,setLoading]=useState(true);

    useEffect(()=>{
        apiFetch('/api/risks')
        .then(r=>{
            if(!r.ok)throw Error('Risk API failed');
            return r.json();
        })
        .then(setRisks)
        .catch(e=>setError(e.message))
        .finally(()=>setLoading(false));
    },[]);

    return <>
        <div className="metrics">
            {['LOW','MEDIUM','HIGH'].map(level=>
                <div className="panel" key={level}>
                    <small>{level} RISK</small>
                    <h2 style={{color:level==='HIGH'?'#ef4444':level==='MEDIUM'?'#eab308':'#22c55e'}}>
                        {risks.filter(r=>r.riskLevel===level).length}
                    </h2>
                </div>
            )}
        </div>

        <div className="panel" style={{overflowX:'auto'}}>
            <h2>Invoice Risk Analysis</h2>
            <p>Rule-based risk assessment</p>
            {loading&&<p>Loading...</p>}
            {error&&<p>{error}</p>}
            <table>
                <thead><tr>
                    <th>Invoice ID</th>
                    <th>Company</th>
                    <th>Amount</th>
                    <th>Risk Score</th>
                    <th>Risk Level</th>
                    <th>Reasons</th>
                </tr></thead>
                <tbody>
                    {risks.map(r=>
                        <tr key={r.invoiceId+'-'+r.companyName}>
                            <td>{r.invoiceId}</td>
                            <td>{r.companyName}</td>
                            <td>{money(r.amount)}</td>
                            <td>{r.riskScore}/100</td>
                            <td style={{
                                color:r.riskLevel==='HIGH'?'#ef4444':
                                r.riskLevel==='MEDIUM'?'#eab308':'#22c55e',
                                fontWeight:'bold'
                            }}>{r.riskLevel}</td>
                            <td>{r.reasons.join(', ')||'No risk flags'}</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </>
}

function AuditDashboard(){
    const [logs,setLogs]=useState<any[]>([]);
    const [error,setError]=useState('');
    const [loading,setLoading]=useState(true);

    useEffect(()=>{
        apiFetch('/api/audit')
        .then(r=>{
            if(!r.ok)throw Error('Audit API failed');
            return r.json();
        })
        .then(setLogs)
        .catch(e=>setError(e.message))
        .finally(()=>setLoading(false));
    },[]);

    return <div className="panel" style={{overflowX:'auto'}}>
        <h2>Permanent Audit History</h2>
        <p>Activity records stored in PostgreSQL</p>
        <p>Total Activities: {logs.length}</p>
        {loading&&<p>Loading...</p>}
        {error&&<p>{error}</p>}
        <table>
            <thead><tr>
                <th>Date & Time</th>
                <th>Invoice ID</th>
                <th>Company</th>
                <th>Action</th>
                <th>Amount</th>
                <th>Approval</th>
                <th>Payment</th>
            </tr></thead>
            <tbody>
                {logs.map(log=>
                    <tr key={log.id}>
                        <td>{new Date(log.timestamp).toLocaleString('en-IN')}</td>
                        <td>{log.invoiceId}</td>
                        <td>{log.companyName}</td>
                        <td>{log.action}</td>
                        <td>{money(log.amount)}</td>
                        <td>{log.approvalStatus}</td>
                        <td>{log.paymentStatus}</td>
                    </tr>
                )}
            </tbody>
        </table>
        {!loading&&!error&&!logs.length&&<p>No audit records</p>}
    </div>
}

function PasswordSettings({request,onLogout}:{request:(url:string,options?:RequestInit)=>Promise<any>;onLogout:()=>void}) {
    const [current,setCurrent] = useState('');
    const [next,setNext] = useState('');
    const [confirmPassword,setConfirmPassword] = useState('');
    const [show,setShow] = useState(false);
    const [busy,setBusy] = useState(false);
    const [message,setMessage] = useState('');

    async function changePassword(e:React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setMessage('');

        if(next.length < 12) {
            setMessage('New password must contain at least 12 characters.');
            return;
        }

        if(next !== confirmPassword) {
            setMessage('New password and confirmation do not match.');
            return;
        }

        if(current === next) {
            setMessage('New password must be different from current password.');
            return;
        }

        setBusy(true);

        try {
            await request('/api/auth/password',{
                method:'PUT',
                headers:{'Content-Type':'application/json'},
                body:JSON.stringify({
                    currentPassword:current,
                    newPassword:next
                })
            });

            window.alert('Password changed successfully. Please sign in again.');
            onLogout();

        } catch(error) {
            setMessage(error instanceof Error ? error.message : 'Password change failed.');
        } finally {
            setBusy(false);
        }
    }

    return <div className="panel">
        <h2>Security & Password</h2>
        <p>Change your account password securely.</p>

        <form onSubmit={changePassword}>
            <label>Current Password
                <input type={show?'text':'password'} value={current}
                    onChange={e=>setCurrent(e.target.value)} required />
            </label>

            <label>New Password
                <input type={show?'text':'password'} value={next}
                    onChange={e=>setNext(e.target.value)}
                    minLength={12} required />
            </label>

            <label>Confirm New Password
                <input type={show?'text':'password'} value={confirmPassword}
                    onChange={e=>setConfirmPassword(e.target.value)} required />
            </label>

            <label>
                <input type="checkbox" checked={show}
                    onChange={e=>setShow(e.target.checked)} />
                Show passwords
            </label>

            <p>Minimum 12 characters required.</p>

            {message && <p role="alert">{message}</p>}

            <button type="submit" disabled={busy}>
                {busy?'Changing Password...':'Change Password'}
            </button>
        </form>
    </div>;
}
function App({user,onLogout}:{user:AuthUser;onLogout:()=>void}){const [theme,setTheme]=useState<"dark"|"light">(()=>localStorage.getItem("invoiceflow-theme")==="light"?"light":"dark");useEffect(()=>{localStorage.setItem("invoiceflow-theme",theme);},[theme]);const isAdmin=user.role==="ADMIN";const canCreate=isAdmin||user.role==="FINANCE";const canApprove=isAdmin||user.role==="APPROVER";const canPay=isAdmin||user.role==="FINANCE";const [rows,setRows]=useState<Invoice[]>([]),[events,setEvents]=useState<string[]>([]),[modal,setModal]=useState(false),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[query,setQuery]=useState(''),[file,setFile]=useState('');const api='/api/invoices';async function request(url:string,options?:RequestInit){const r=await apiFetch(url,options);if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.message||`Request failed ${r.status}`)}return r.status===204?null:r.json()};async function load(){setRows(await request(api))};useEffect(()=>{load().catch(e=>setMsg(e.message))},[]);async function act(action:string,i:Invoice){if(busy||!confirm(`${action} ${i.invoiceId}?`))return;setBusy(true);try{const p=new URLSearchParams({id:i.invoiceId,company:i.companyName});await request(`${api}${action==='delete'?'':'/'+action}?${p}`,{method:action==='delete'?'DELETE':'PUT'});setEvents(e=>[`${new Date().toLocaleString()} Â· ${action.toUpperCase()} Â· ${i.invoiceId} Â· ${i.companyName}`,...e]);setMsg('Operation successful');await load()}catch(e){setMsg(String(e))}finally{setBusy(false)}}
async function create(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget);setBusy(true);try{const i=await request(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceId:f.get('id'),companyName:f.get('company'),amount:Number(f.get('amount'))})});setEvents(v=>[`CREATED Â· ${i.invoiceId} Â· ${new Date().toLocaleString()}`,...v]);setModal(false);setMsg('Invoice created successfully');await load()}catch(e){setMsg(String(e))}finally{setBusy(false)}}
const total=rows.reduce((s,i)=>s+i.amount,0),paid=rows.filter(i=>i.paymentStatus==='PAID').reduce((s,i)=>s+i.amount,0);function table(items:Invoice[],mode=''){const showActions=(mode==='approve'&&canApprove)||(mode==='pay'&&canPay)||(mode==='all'&&isAdmin);return <div className="panel"><table><thead><tr>{['Invoice','Company','Amount','Approval','Payment',...(showActions?['Action']:[])].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{items.map(i=><tr key={i.invoiceId+i.companyName}><td>{i.invoiceId}</td><td>{i.companyName}</td><td>{money(i.amount)}</td><td><span className={"status-badge status-"+i.status.toLowerCase()}>{i.status}</span></td><td><span className={"status-badge status-"+i.paymentStatus.toLowerCase()}>{i.paymentStatus}</span></td>{showActions&&<td>{(mode==='approve'?['approve','reject']:mode==='pay'&&i.paymentStatus==='UNPAID'?['pay']:mode==='all'&&isAdmin&&i.status==='PENDING'?['delete']:[]).map(a=><button disabled={busy} key={a} onClick={()=>act(a,i)}>{a==='pay'?'Mark as Paid':a}</button>)}</td>}</tr>)}</tbody></table>{!items.length&&<p>No invoices</p>}</div>};function metrics(){return <div className="metrics">{[['Total invoices',rows.length],['Total amount',money(total)],['Pending',rows.filter(i=>i.status==='PENDING').length],['Paid amount',money(paid)]].map(([k,v])=><div className="panel" key={k}><small>{k}</small><h2>{v}</h2></div>)}</div>};function charts(){return <div className="panel"><h2>Invoice amounts</h2>{rows.map(i=><div key={i.invoiceId+i.companyName}><p>{i.companyName} Â· {money(i.amount)}</p><div className="bar" style={{width:`${100*i.amount/Math.max(1,...rows.map(r=>r.amount))}%`}}/></div>)}</div>};function csv(){const esc=(v:unknown)=>'"'+String(v).replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"';const text=[['Invoice','Company','Amount','Status','Payment'],...rows.map(i=>[i.invoiceId,i.companyName,i.amount,i.status,i.paymentStatus])].map(r=>r.map(esc).join(',')).join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='invoices.csv';a.click();URL.revokeObjectURL(url)}
return <div className={"workspace theme-"+theme}><aside><h2 className="brand-logo"><Layers size={27}/> InvoiceFlow</h2><small>ROYAL BLACK & GOLD</small>{menus.map((m,i)=>((user.role==="ADMIN" || !["/audit","/employees","/security"].includes(paths[i])) && (user.role!=="FINANCE" || paths[i]!=="/approvals") && (user.role!=="APPROVER" || !["/capture","/payments"].includes(paths[i]))) ? <NavLink key={m} to={paths[i]} end={i===0}>{React.createElement(menuIcons[i],{size:18})}<span>{m}</span></NavLink>:null)}<div className="sidebar-profile">
    <div className="profile-details">
        <div className="profile-avatar">
            {user.fullName.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join("").toUpperCase()}
        </div>
        <div className="profile-info">
            <strong>{user.fullName}</strong>
            <small>{user.role}</small>
        </div>
    </div>
    <button className="logout-button" onClick={onLogout}>
        <LogOut size={17}/> Sign out
    </button>
</div></aside><main><header><span>FINANCIAL COMMAND CENTRE</span><Notifications rows={rows} role={user.role}/><button className="theme-toggle" title="Switch appearance" onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>} {theme==="dark"?"Light Mode":"Dark Mode"}</button>{canCreate&&<button onClick={()=>{setMsg('');setModal(true)}}>+ New Invoice</button>}</header>{msg&&<p role="status" className="panel">{msg}</p>}<Routes><Route path="/" element={<><h1>Financial Overview</h1>{metrics()}{charts()}{table(rows.slice(-5))}</>}/><Route path="/invoices" element={<><h1>All Invoices</h1><input placeholder="Search invoices" value={query} onChange={e=>setQuery(e.target.value)}/>{table(rows.filter(i=>(i.invoiceId+' '+i.companyName).toLowerCase().includes(query.toLowerCase())),'all')}</>}/><Route path="/capture" element={canCreate?<><h1>Smart Capture</h1><SmartCapture onSaved={load}/></>:<h1>Access Denied</h1>}/><Route path="/approvals" element={canApprove?<><h1>Approvals</h1>{table(rows.filter(i=>i.status==='PENDING'),'approve')}</>:<h1>Access Denied</h1>}/><Route path="/payments" element={canPay?<><h1>Payments</h1>{metrics()}{table(rows.filter(i=>i.status==='APPROVED'),'pay')}</>:<h1>Access Denied</h1>}/><Route path="/analytics" element={<Analytics rows={rows} theme={theme} onExport={csv}/>}/><Route path="/risks" element={<><h1>Risk Intelligence</h1><RiskDashboard/></>}/><Route path="/audit" element={isAdmin?<><h1>Audit History</h1><AuditDashboard/></>:<h1>Access Denied</h1>}/><Route path="/employees" element={user.role==="ADMIN"?<UserManagement request={apiFetch}/>:<h1>Access Denied</h1>}/><Route path="/security" element={isAdmin?<SecurityDashboard request={apiFetch}/>:<h1>Access Denied</h1>}/><Route path="/settings" element={<><h1>Settings</h1><div className="panel"><h2>Royal Black & Gold</h2><button onClick={()=>request(api+'/dashboard').then(()=>setMsg('CONNECTED')).catch(()=>setMsg('DISCONNECTED'))}>Test Connection</button><p>PostgreSQL integrated. JWT authentication enabled.</p></div><PasswordSettings request={request} onLogout={onLogout}/></>}/></Routes></main>{canCreate&&modal&&<div className="overlay"><form className="panel" onSubmit={create}><h2>Create Invoice</h2><label>Invoice ID<input name="id" required/></label><label>Company Name<input name="company" required/></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required/></label><p>{msg}</p><button disabled={busy}>Create Invoice</button><button type="button" disabled={busy} onClick={()=>setModal(false)}>Cancel</button></form></div>}</div>}
createRoot(document.getElementById('root')!).render(<BrowserRouter><SecureApp/></BrowserRouter>);

