import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Trophy, Wallet, ShieldCheck, Target, History, Search, UserPlus, LogIn, RefreshCw } from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

function money(n) {
  return Number(n || 0).toLocaleString("ro-RO");
}

function dateRo(value) {
  return new Date(value).toLocaleString("ro-RO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function App() {
  const [token, setToken] = useState(localStorage.getItem("ba_token") || "");
  const [user, setUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [categories, setCategories] = useState([]);
  const [missions, setMissions] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [bets, setBets] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [ticket, setTicket] = useState([]);
  const [stake, setStake] = useState(50);
  const [filters, setFilters] = useState({ category: "all", competition: "all", search: "" });
  const [authMode, setAuthMode] = useState("register");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [message, setMessage] = useState("");

  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  async function api(path, options = {}) {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        ...headers
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "A apărut o eroare.");
    return data;
  }

  async function loadPublic() {
    const query = new URLSearchParams(filters).toString();
    const [m, c, ms, lb] = await Promise.all([
      api(`/api/matches?${query}`),
      api("/api/categories"),
      api("/api/missions"),
      api("/api/leaderboard")
    ]);
    setMatches(m);
    setCategories(c);
    setMissions(ms);
    setLeaderboard(lb);
  }

  async function loadPrivate() {
    if (!token) return;
    const [me, myBets] = await Promise.all([api("/api/me"), api("/api/bets")]);
    setUser(me.user);
    setCompleted(me.completedMissions);
    setBets(myBets);
  }

  useEffect(() => { loadPublic().catch(e => setMessage(e.message)); }, [filters.category, filters.competition, filters.search]);
  useEffect(() => { loadPrivate().catch(() => setToken("")); }, [token]);

  const competitions = useMemo(() => {
    const names = categories.map(c => c.competition);
    return ["all", ...Array.from(new Set(names))];
  }, [categories]);

  const totalOdds = ticket.reduce((acc, item) => acc * item.odd, 1);
  const potentialWin = Math.floor(Number(stake || 0) * totalOdds);

  function togglePick(match, pick, odd) {
    setTicket(prev => {
      const without = prev.filter(x => x.matchId !== match.id);
      const exists = prev.some(x => x.matchId === match.id && x.pick === pick);
      if (exists) return without;
      return [...without, {
        matchId: match.id,
        pick,
        odd,
        label: `${match.home_team} - ${match.away_team}`,
        competition: match.competition
      }];
    });
  }

  async function submitAuth(e) {
    e.preventDefault();
    try {
      const path = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = authMode === "register"
        ? form
        : { username: form.username, password: form.password };

      const data = await api(path, { method: "POST", body: JSON.stringify(payload) });
      localStorage.setItem("ba_token", data.token);
      setToken(data.token);
      setUser(data.user);
      setMessage(authMode === "register" ? "Cont creat. Ai primit monede virtuale." : "Te-ai conectat.");
      setForm({ username: "", email: "", password: "" });
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function placeBet() {
    try {
      const data = await api("/api/bets", {
        method: "POST",
        body: JSON.stringify({ stake: Number(stake), items: ticket.map(({ matchId, pick }) => ({ matchId, pick })) })
      });
      setTicket([]);
      setUser(data.user);
      setMessage(`Bilet plasat. Câștig posibil: ${money(data.potentialWin)} monede.`);
      await Promise.all([loadPrivate(), loadPublic()]);
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function claimMission(id) {
    try {
      const data = await api(`/api/missions/${id}/claim`, { method: "POST" });
      setUser(data.user);
      setMessage(`Ai primit ${money(data.awarded.reward)} monede.`);
      await loadPrivate();
    } catch (e) {
      setMessage(e.message);
    }
  }

  async function dailyBonus() {
    try {
      const data = await api("/api/daily-bonus", { method: "POST" });
      setUser(data.user);
      setMessage("Bonus zilnic revendicat.");
      await loadPrivate();
    } catch (e) {
      setMessage(e.message);
    }
  }

  function logout() {
    localStorage.removeItem("ba_token");
    setToken("");
    setUser(null);
    setBets([]);
    setCompleted([]);
  }

  return (
    <div>
      <header className="nav">
        <div className="brand">
          <div className="logo">BA</div>
          <div>
            <h1>BetArena Virtuală Pro</h1>
            <p>Competiție sportivă cu monede virtuale. Fără bani reali.</p>
          </div>
        </div>

        <div className="account">
          <Wallet size={20} />
          <div>
            <span>Sold</span>
            <strong>{money(user?.coins || 0)}</strong>
          </div>
          {user ? <button onClick={logout} className="ghost">Ieși</button> : null}
        </div>
      </header>

      {message && <div className="toast" onClick={() => setMessage("")}>{message}</div>}

      <main>
        <section className="hero">
          <div>
            <span className="pill">România • Europa • Internațional</span>
            <h2>Pariuri virtuale, misiuni, clasamente și meciuri actualizabile prin API sportiv</h2>
            <p>
              Aplicația este gândită pentru divertisment și competiție între utilizatori:
              cont, sold virtual, bilete, misiuni, categorii clare și top utilizatori.
            </p>
            <div className="heroGrid">
              <div><ShieldCheck /> Fără depuneri</div>
              <div><Target /> Misiuni cu recompense</div>
              <div><Trophy /> Clasament</div>
              <div><RefreshCw /> API sportiv pregătit</div>
            </div>
          </div>

          <form className="auth" onSubmit={submitAuth}>
            <div className="tabs">
              <button type="button" className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}><UserPlus size={16}/> Cont nou</button>
              <button type="button" className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}><LogIn size={16}/> Login</button>
            </div>
            <input placeholder="Username sau email" value={form.username} onChange={e => setForm({...form, username: e.target.value})} />
            {authMode === "register" && <input placeholder="Email opțional" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />}
            <input placeholder="Parolă" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
            <button>{authMode === "register" ? "Creează cont" : "Intră în cont"}</button>
            <small>Primești monede virtuale la înscriere. Nu există retrageri sau bani reali.</small>
          </form>
        </section>

        <section className="categories">
          <article className="cat active" onClick={() => setFilters({...filters, category: "all"})}>Toate meciurile</article>
          <article className="cat" onClick={() => setFilters({...filters, category: "romania"})}>Fotbal România</article>
          <article className="cat" onClick={() => setFilters({...filters, category: "international"})}>Internațional</article>
          <article className="cat" onClick={() => setFilters({...filters, competition: "Champions League"})}>Cupe europene</article>
        </section>

        <section className="layout">
          <div className="panel">
            <div className="sectionHead">
              <div>
                <span className="eyebrow">Meciuri</span>
                <h3>Oferta sportivă</h3>
              </div>
              <div className="filters">
                <div className="search"><Search size={16}/><input placeholder="Caută echipă..." value={filters.search} onChange={e => setFilters({...filters, search: e.target.value})} /></div>
                <select value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}>
                  <option value="all">Toate</option>
                  <option value="romania">România</option>
                  <option value="international">Internațional</option>
                </select>
                <select value={filters.competition} onChange={e => setFilters({...filters, competition: e.target.value})}>
                  {competitions.map(c => <option key={c} value={c}>{c === "all" ? "Toate competițiile" : c}</option>)}
                </select>
              </div>
            </div>

            <div className="matches">
              {matches.map(match => (
                <article className="match" key={match.id}>
                  <div className="matchTop">
                    <div>
                      <b>{match.home_team} - {match.away_team}</b>
                      <p>{match.competition} • {match.country} • {dateRo(match.start_time)}</p>
                    </div>
                    <span>{match.category === "romania" ? "România" : "Internațional"}</span>
                  </div>
                  <div className="odds">
                    {[
                      ["1", match.odds_home],
                      ["X", match.odds_draw],
                      ["2", match.odds_away]
                    ].map(([pick, odd]) => {
                      const selected = ticket.some(x => x.matchId === match.id && x.pick === pick);
                      return <button key={pick} className={selected ? "selected" : ""} onClick={() => togglePick(match, pick, odd)}>
                        <small>{pick}</small><strong>{Number(odd).toFixed(2)}</strong>
                      </button>
                    })}
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="side">
            <div className="panel ticket">
              <span className="eyebrow">Bilet</span>
              <h3>Bilet virtual</h3>
              {ticket.length === 0 ? <p className="empty">Alege pronosticuri din oferta sportivă.</p> : ticket.map(item => (
                <div className="ticketItem" key={item.matchId}>
                  <div><b>{item.label}</b><p>{item.pick} • {item.competition}</p></div>
                  <strong>{item.odd.toFixed(2)}</strong>
                </div>
              ))}
              <label>Miză</label>
              <input type="number" min="10" step="10" value={stake} onChange={e => setStake(e.target.value)} />
              <div className="sum"><span>Cotă totală</span><b>{totalOdds.toFixed(2)}</b></div>
              <div className="sum"><span>Câștig posibil</span><b>{money(potentialWin)}</b></div>
              <button disabled={!user || ticket.length === 0} onClick={placeBet}>Plasează bilet</button>
            </div>

            <div className="panel warning">
              <b>Regulă de siguranță</b>
              <p>Platforma este pentru joc virtual. Nu acceptă bani reali, depuneri, retrageri sau credit.</p>
            </div>
          </aside>
        </section>

        <section className="threeCols">
          <div className="panel">
            <span className="eyebrow">Misiuni</span>
            <h3>Recompense virtuale</h3>
            {missions.map(m => {
              const done = completed.includes(m.id);
              return <div className="mission" key={m.id}>
                <div><b>{m.title}</b><p>{m.description}</p><span>+{money(m.reward)} monede</span></div>
                <button disabled={!user || done} onClick={() => claimMission(m.id)}>{done ? "Gata" : "Ia"}</button>
              </div>
            })}
            <button disabled={!user} onClick={dailyBonus} className="wide">Bonus zilnic</button>
          </div>

          <div className="panel">
            <span className="eyebrow">Istoric</span>
            <h3>Biletele mele</h3>
            {bets.length === 0 ? <p className="empty"><History size={18}/> Nu ai bilete plasate.</p> : bets.map(b => (
              <div className="historyCard" key={b.id}>
                <b>{b.status}</b>
                <p>Miză: {money(b.stake)} • Cotă: {b.total_odds} • Posibil: {money(b.potential_win)}</p>
                <small>{dateRo(b.created_at)}</small>
              </div>
            ))}
          </div>

          <div className="panel">
            <span className="eyebrow">Top</span>
            <h3>Clasament</h3>
            <table>
              <tbody>
                {leaderboard.map((u, i) => (
                  <tr key={u.username}>
                    <td>#{i + 1}</td>
                    <td>{u.username}</td>
                    <td>{money(u.coins)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer>
        <p>BetArena Virtuală Pro • Demo full-stack • Doar monede virtuale • Fără bani reali</p>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);