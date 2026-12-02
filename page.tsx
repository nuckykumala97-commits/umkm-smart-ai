"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";
import {
  LayoutDashboard, Wallet, Package, Bot, Megaphone, FileBarChart,
  LogOut, Plus, Send, Sparkles, TrendingUp, TrendingDown, Menu, X,
  LoaderCircle, Trash2, RefreshCw
} from "lucide-react";

type Tx = { id: string; kind: "income" | "expense"; amount: number; category: string; note: string | null; tx_date: string };
type Stock = { id: string; name: string; unit: string; quantity: number; min_quantity: number; cost_per_unit: number };
type Tab = "dashboard" | "finance" | "inventory" | "assistant" | "marketing" | "reports";

const money = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0);

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [business, setBusiness] = useState("");
  const [businessType, setBusinessType] = useState("Kerajinan");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [txKind, setTxKind] = useState<"income" | "expense">("income");
  const [txAmount, setTxAmount] = useState("");
  const [txCategory, setTxCategory] = useState("");
  const [txNote, setTxNote] = useState("");
  const [stockName, setStockName] = useState("");
  const [stockQty, setStockQty] = useState("");
  const [stockUnit, setStockUnit] = useState("pcs");
  const [stockMin, setStockMin] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [marketingPrompt, setMarketingPrompt] = useState("Buatkan ide promosi untuk produk saya");
  const [businessName, setBusinessName] = useState("");
  const [profileType, setProfileType] = useState("Kerajinan");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadData();
  }, [session]);

  async function loadData() {
    if (!session) return;
    setBusy(true);
    const [tx, inv, prof] = await Promise.all([
      supabase.from("transactions").select("*").order("tx_date", { ascending: false }).limit(100),
      supabase.from("inventory").select("*").order("name"),
      supabase.from("business_profiles").select("*").maybeSingle()
    ]);
    if (tx.error || inv.error) setNotice("Gagal memuat data. Pastikan SQL database sudah dijalankan.");
    else { setTransactions(tx.data || []); setStocks(inv.data || []); }
    if (prof.data) { setBusinessName(prof.data.business_name || ""); setProfileType(prof.data.business_type || "Lainnya"); }
    setBusy(false);
  }

  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setNotice("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setNotice(result.error.message);
    else if (authMode === "signup") setNotice("Akun dibuat. Jika verifikasi email aktif, cek kotak masuk untuk konfirmasi.");
    setBusy(false);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    const { error } = await supabase.from("business_profiles").upsert({
      user_id: session.user.id, business_name: businessName, business_type: profileType, updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    setNotice(error ? error.message : "Profil usaha tersimpan.");
  }

  async function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!session || Number(txAmount) <= 0 || !txCategory.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("transactions").insert({
      user_id: session.user.id, kind: txKind, amount: Number(txAmount), category: txCategory,
      note: txNote || null, tx_date: new Date().toISOString().slice(0, 10)
    });
    setNotice(error ? error.message : "Transaksi berhasil disimpan.");
    if (!error) { setTxAmount(""); setTxCategory(""); setTxNote(""); await loadData(); }
    setBusy(false);
  }

  async function addStock(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !stockName.trim() || Number(stockQty) < 0) return;
    setBusy(true);
    const { error } = await supabase.from("inventory").insert({
      user_id: session.user.id, name: stockName, quantity: Number(stockQty), unit: stockUnit,
      min_quantity: Number(stockMin || 0), cost_per_unit: 0
    });
    setNotice(error ? error.message : "Persediaan berhasil ditambahkan.");
    if (!error) { setStockName(""); setStockQty(""); setStockMin(""); await loadData(); }
    setBusy(false);
  }

  async function deleteStock(id: string) {
    const { error } = await supabase.from("inventory").delete().eq("id", id);
    setNotice(error ? error.message : "Item persediaan dihapus.");
    await loadData();
  }

  async function askAI(prompt: string) {
    if (!session || !prompt.trim()) return;
    setBusy(true); setAnswer("");
    const { data } = await supabase.auth.getSession();
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ question: prompt })
    });
    const result = await response.json();
    setAnswer(result.answer || result.error || "AI belum dapat memberikan jawaban.");
    setBusy(false);
  }

  const income = useMemo(() => transactions.filter(t => t.kind === "income").reduce((s, t) => s + Number(t.amount), 0), [transactions]);
  const expense = useMemo(() => transactions.filter(t => t.kind === "expense").reduce((s, t) => s + Number(t.amount), 0), [transactions]);
  const profit = income - expense;
  const nav = [
    ["dashboard", "Dashboard", LayoutDashboard], ["finance", "Keuangan", Wallet],
    ["inventory", "Persediaan", Package], ["assistant", "AI Assistant", Bot],
    ["marketing", "Marketing AI", Megaphone], ["reports", "Laporan", FileBarChart]
  ] as const;

  if (loading) return <div className="center-screen"><LoaderCircle className="spin"/> Memuat UMKM SMART AI...</div>;

  if (!session) return (
    <main className="auth-page">
      <section className="auth-art">
        <div className="brand-mark">✦</div><p className="eyebrow">SMARTER BUSINESS, BETTER FUTURE</p>
        <h1>Kelola usaha lebih cerdas bersama AI.</h1>
        <p>Satu ruang untuk mengelola keuangan, persediaan, dan mengembangkan bisnis UMKM.</p>
        <div className="art-stats"><div><b>Keuangan</b><span>Pantau arus kas</span></div><div><b>Persediaan</b><span>Kontrol stok</span></div><div><b>AI Assistant</b><span>Dapatkan insight</span></div></div>
      </section>
      <section className="auth-card">
        <div className="logo"><span>✦</span> UMKM SMART AI</div>
        <h2>{authMode === "login" ? "Selamat datang kembali" : "Buat akun usaha"}</h2>
        <p className="muted">Masuk untuk mengelola bisnis Anda.</p>
        <form onSubmit={authenticate} className="stack">
          <label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com"/></label>
          <label>Password<input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter"/></label>
          <button className="primary" disabled={busy}>{busy ? "Memproses..." : authMode === "login" ? "Masuk" : "Daftar akun"}</button>
        </form>
        <p className="switch-auth">{authMode === "login" ? "Belum punya akun?" : "Sudah punya akun?"} <button onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}>{authMode === "login" ? "Daftar" : "Masuk"}</button></p>
        {notice && <p className="notice">{notice}</p>}
        <p className="tiny">Data usaha Anda dipisahkan berdasarkan akun pengguna.</p>
      </section>
    </main>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="logo"><span>✦</span> UMKM SMART AI</div>
        <div className="workspace"><div className="workspace-icon">U</div><div><b>{businessName || "Usaha Saya"}</b><small>{profileType}</small></div></div>
        <p className="nav-label">MENU UTAMA</p>
        <nav>{nav.map(([id, label, Icon]) => <button key={id} className={tab === id ? "nav-item active" : "nav-item"} onClick={() => { setTab(id); setMobileNav(false); }}><Icon size={18}/>{label}{id === "assistant" && <span className="new-tag">AI</span>}</button>)}</nav>
        <div className="sidebar-bottom"><div className="secure-note"><Sparkles size={16}/><span>Kelola usaha dengan lebih cerdas.</span></div><button className="nav-item" onClick={() => supabase.auth.signOut()}><LogOut size={18}/>Keluar</button></div>
      </aside>
      {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Tutup menu"/>}
      <main className="main">
        <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)}><Menu/></button><div><span className="muted">Workspace / </span><b>{nav.find(n => n[0] === tab)?.[1]}</b></div><div className="top-right"><span className="online-dot"/> Sistem aktif <button className="avatar">{session.user.email?.[0].toUpperCase()}</button></div></header>
        <div className="content">
          {notice && <div className="notice-bar">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
          {tab === "dashboard" && <>
            <div className="page-heading"><div><p className="eyebrow">RINGKASAN BISNIS</p><h1>Dashboard usaha</h1><p className="muted">Pantau kondisi bisnis Anda dalam satu tampilan.</p></div><button className="outline" onClick={loadData}><RefreshCw size={16}/> Perbarui</button></div>
            <form className="profile-strip" onSubmit={saveProfile}><div><b>Profil usaha</b><small>Lengkapi agar rekomendasi AI lebih relevan.</small></div><input aria-label="Nama usaha" placeholder="Nama usaha" value={businessName} onChange={e => setBusinessName(e.target.value)}/><select value={profileType} onChange={e => setProfileType(e.target.value)}><option>Kerajinan</option><option>Kuliner</option><option>Fashion</option><option>Perdagangan</option><option>Jasa</option><option>Lainnya</option></select><button className="small-primary">Simpan</button></form>
            <div className="stat-grid"><Stat title="Total pemasukan" value={money(income)} icon={<TrendingUp/>} tone="green"/><Stat title="Total pengeluaran" value={money(expense)} icon={<TrendingDown/>} tone="orange"/><Stat title="Estimasi laba" value={money(profit)} icon={<Wallet/>} tone="blue"/><Stat title="Item persediaan" value={String(stocks.length)} icon={<Package/>} tone="purple"/></div>
            <div className="two-col"><section className="panel"><div className="panel-head"><div><h3>Transaksi terbaru</h3><p className="muted">Aktivitas keuangan yang terakhir dicatat</p></div><button className="text-button" onClick={() => setTab("finance")}>Lihat semua</button></div>{transactions.slice(0,6).length ? transactions.slice(0,6).map(t => <div className="list-row" key={t.id}><div className={`row-icon ${t.kind}`}>{t.kind === "income" ? <TrendingUp size={17}/> : <TrendingDown size={17}/>}</div><div className="row-main"><b>{t.category}</b><small>{t.tx_date}{t.note ? ` · ${t.note}` : ""}</small></div><strong className={t.kind === "income" ? "positive" : "negative"}>{t.kind === "income" ? "+" : "-"}{money(Number(t.amount))}</strong></div>) : <Empty text="Belum ada transaksi. Tambahkan transaksi pertama Anda."/>}</section>
            <section className="panel"><div className="panel-head"><div><h3>Status persediaan</h3><p className="muted">Pantau stok yang perlu diperhatikan</p></div><button className="text-button" onClick={() => setTab("inventory")}>Kelola stok</button></div>{stocks.slice(0,6).length ? stocks.slice(0,6).map(s => <div className="list-row" key={s.id}><div className="row-icon stock"><Package size={17}/></div><div className="row-main"><b>{s.name}</b><small>{s.quantity} {s.unit} tersedia</small></div><span className={Number(s.quantity) <= Number(s.min_quantity) ? "stock-low" : "stock-ok"}>{Number(s.quantity) <= Number(s.min_quantity) ? "Stok rendah" : "Aman"}</span></div>) : <Empty text="Belum ada data persediaan."/>}</section></div>
            <div className="ai-banner"><div className="ai-symbol"><Sparkles/></div><div><b>Butuh saran untuk mengembangkan usaha?</b><p>Tanyakan kondisi bisnis Anda kepada AI Assistant berdasarkan data yang sudah dicatat.</p></div><button onClick={() => setTab("assistant")}>Tanya AI <Send size={15}/></button></div>
          </>}
          {tab === "finance" && <><PageTitle eyebrow="PENCATATAN" title="Manajemen keuangan" desc="Catat pemasukan dan pengeluaran usaha Anda."/><div className="stat-grid three"><Stat title="Pemasukan" value={money(income)} icon={<TrendingUp/>} tone="green"/><Stat title="Pengeluaran" value={money(expense)} icon={<TrendingDown/>} tone="orange"/><Stat title="Selisih" value={money(profit)} icon={<Wallet/>} tone="blue"/></div><section className="panel"><h3>Tambah transaksi</h3><form className="form-grid" onSubmit={addTransaction}><label>Jenis transaksi<select value={txKind} onChange={e => setTxKind(e.target.value as "income"|"expense")}><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></label><label>Nominal (Rp)<input type="number" min="1" required value={txAmount} onChange={e => setTxAmount(e.target.value)} placeholder="Contoh: 150000"/></label><label>Kategori<input required value={txCategory} onChange={e => setTxCategory(e.target.value)} placeholder="Penjualan / bahan baku"/></label><label>Keterangan<input value={txNote} onChange={e => setTxNote(e.target.value)} placeholder="Catatan tambahan"/></label><button className="primary form-action"><Plus size={17}/> Simpan transaksi</button></form></section><section className="panel"><h3>Riwayat transaksi</h3><div className="table-wrap"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th></tr></thead><tbody>{transactions.map(t => <tr key={t.id}><td>{t.tx_date}</td><td>{t.kind === "income" ? "Pemasukan" : "Pengeluaran"}</td><td>{t.category}</td><td>{t.note || "-"}</td><td className={t.kind === "income" ? "positive" : "negative"}>{money(Number(t.amount))}</td></tr>)}</tbody></table>{!transactions.length && <Empty text="Belum ada transaksi."/>}</div></section></>}
          {tab === "inventory" && <><PageTitle eyebrow="OPERASIONAL" title="Manajemen persediaan" desc="Kelola stok bahan baku maupun produk jadi."/><section className="panel"><h3>Tambah item persediaan</h3><form className="form-grid inventory-form" onSubmit={addStock}><label>Nama item<input required value={stockName} onChange={e => setStockName(e.target.value)} placeholder="Contoh: Tepung terigu"/></label><label>Jumlah stok<input type="number" min="0" step="any" required value={stockQty} onChange={e => setStockQty(e.target.value)} placeholder="0"/></label><label>Satuan<select value={stockUnit} onChange={e => setStockUnit(e.target.value)}><option>pcs</option><option>kg</option><option>gram</option><option>meter</option><option>liter</option><option>pack</option><option>lusin</option></select></label><label>Batas minimum stok<input type="number" min="0" step="any" value={stockMin} onChange={e => setStockMin(e.target.value)} placeholder="0"/></label><button className="primary form-action"><Plus size={17}/> Tambah item</button></form></section><section className="panel"><h3>Daftar persediaan</h3><div className="table-wrap"><table><thead><tr><th>Nama item</th><th>Jumlah</th><th>Batas minimum</th><th>Status</th><th></th></tr></thead><tbody>{stocks.map(s => <tr key={s.id}><td><b>{s.name}</b></td><td>{s.quantity} {s.unit}</td><td>{s.min_quantity} {s.unit}</td><td><span className={Number(s.quantity) <= Number(s.min_quantity) ? "stock-low" : "stock-ok"}>{Number(s.quantity) <= Number(s.min_quantity) ? "Perlu restock" : "Aman"}</span></td><td><button className="icon-button danger" onClick={() => deleteStock(s.id)} aria-label="Hapus item"><Trash2 size={16}/></button></td></tr>)}</tbody></table>{!stocks.length && <Empty text="Belum ada item persediaan."/>}</div></section></>}
          {tab === "assistant" && <><PageTitle eyebrow="ARTIFICIAL INTELLIGENCE" title="AI Business Assistant" desc="Diskusikan kondisi dan strategi usaha berdasarkan data yang tercatat."/><div className="assistant-layout"><section className="chat-panel"><div className="chat-head"><div className="ai-symbol"><Bot/></div><div><b>UMKM SMART AI Assistant</b><small><span className="online-dot"/> Siap membantu analisis usaha</small></div></div><div className="chat-body"><div className="bot-message"><b>Halo! Saya asisten bisnis AI Anda.</b><p>Saya dapat membantu menganalisis pemasukan, pengeluaran, persediaan, dan memberikan ide pengembangan usaha berdasarkan data yang tersimpan.</p><small>Contoh: “Bagaimana kondisi keuangan usaha saya?”</small></div>{answer && <div className="bot-message answer">{answer}</div>}{busy && <div className="bot-message"><LoaderCircle className="spin"/> Sedang menganalisis...</div>}</div><form className="chat-input" onSubmit={e => { e.preventDefault(); const q = question; setQuestion(""); askAI(q); }}><input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Tanyakan sesuatu tentang usaha Anda..."/><button className="primary" disabled={busy || !question.trim()}><Send size={17}/></button></form></section><aside className="suggestions"><h3>Contoh pertanyaan</h3>{["Analisis kondisi keuangan usaha saya","Apa yang perlu saya perbaiki dari persediaan?","Berikan strategi meningkatkan keuntungan","Buatkan rencana pengembangan usaha 30 hari"].map(q => <button key={q} onClick={() => { setQuestion(q); }}><Sparkles size={15}/>{q}</button>)}<div className="privacy-note">AI menggunakan ringkasan data usaha pada akun Anda. Periksa kembali rekomendasi sebelum mengambil keputusan.</div></aside></div></>}
          {tab === "marketing" && <><PageTitle eyebrow="PEMASARAN DIGITAL" title="AI Marketing Assistant" desc="Buat ide promosi dan materi pemasaran untuk produk Anda."/><section className="panel marketing-panel"><div className="ai-symbol"><Megaphone/></div><h3>Asisten pemasaran UMKM</h3><p className="muted">Ceritakan produk atau kebutuhan promosi Anda.</p><textarea value={marketingPrompt} onChange={e => setMarketingPrompt(e.target.value)} rows={4}/><button className="primary" onClick={() => { setTab("assistant"); setQuestion(marketingPrompt); askAI(marketingPrompt); }} disabled={busy}><Sparkles size={17}/> Buat ide pemasaran dengan AI</button>{answer && <div className="generated-answer">{answer}</div>}</section></>}
          {tab === "reports" && <><PageTitle eyebrow="ANALISIS BISNIS" title="Laporan usaha" desc="Ringkasan berdasarkan seluruh transaksi yang sudah Anda catat."/><div className="stat-grid three"><Stat title="Total pemasukan" value={money(income)} icon={<TrendingUp/>} tone="green"/><Stat title="Total pengeluaran" value={money(expense)} icon={<TrendingDown/>} tone="orange"/><Stat title="Laba / (rugi)" value={money(profit)} icon={<FileBarChart/>} tone="blue"/></div><section className="panel"><h3>Ringkasan keuangan</h3><div className="report-line"><span>Total pemasukan</span><b className="positive">{money(income)}</b></div><div className="report-line"><span>Total pengeluaran</span><b className="negative">{money(expense)}</b></div><div className="report-line total"><span>Selisih pemasukan dan pengeluaran</span><b>{money(profit)}</b></div><p className="tiny">Catatan: laporan ini menjumlahkan transaksi yang tercatat di aplikasi, bukan otomatis laporan akuntansi lengkap. Pastikan seluruh transaksi sudah dimasukkan.</p></section></>}
          <footer>© 2026 UMKM SMART AI · Asisten digital untuk pengembangan UMKM</footer>
        </div>
      </main>
    </div>
  );
}

function Stat({ title, value, icon, tone }: { title: string; value: string; icon: React.ReactNode; tone: string }) {
  return <div className="stat-card"><div><span>{title}</span><strong>{value}</strong></div><div className={`stat-icon ${tone}`}>{icon}</div></div>;
}
function PageTitle({ eyebrow, title, desc }: { eyebrow: string; title: string; desc: string }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{desc}</p></div></div>;
}
function Empty({ text }: { text: string }) { return <div className="empty-state">{text}</div>; }
