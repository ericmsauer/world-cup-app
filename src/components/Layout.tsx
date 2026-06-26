import { Link, NavLink, Outlet } from "react-router-dom";
import tournamentData from "../../data/matches.json";
import type { TournamentData } from "../types";

export const data = tournamentData as TournamentData;

export function Layout() {
  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">WC</span>
            <div>
              <strong>2026 FIFA World Cup</strong>
              <span>USA · Canada · Mexico</span>
            </div>
          </Link>
          <nav className="nav">
            <NavLink to="/" end>
              Group Stage
            </NavLink>
            <NavLink to="/bracket">Bracket</NavLink>
            <NavLink to="/upcoming">Upcoming</NavLink>
          </nav>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
