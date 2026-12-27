import { useState } from "react";
import { HomePage } from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { useGameRunning } from "./hooks/useGameStatus";
import "./App.css";

type PageId = "home" | "replays" | "maps" | "about";

const NAV: { id: PageId; label: string; ready: boolean }[] = [
  { id: "home", label: "홈", ready: true },
  { id: "replays", label: "리플레이", ready: false },
  { id: "maps", label: "맵", ready: false },
  { id: "about", label: "정보", ready: true },
];

function App() {
  const [page, setPage] = useState<PageId>("home");
  const gameRunning = useGameRunning();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          SC Support
          <span className="brand-sub">비공식 런처</span>
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${page === n.id ? "active" : ""}`}
              disabled={!n.ready}
              onClick={() => setPage(n.id)}
            >
              {n.label}
              {!n.ready && <span className="soon">준비 중</span>}
            </button>
          ))}
        </nav>
        <div className={`status ${gameRunning ? "on" : ""}`}>
          <span className="dot" />
          {gameRunning ? "게임 실행 중" : "게임 꺼짐"}
        </div>
      </aside>

      <main className="content">
        {page === "home" && <HomePage gameRunning={gameRunning} />}
        {page === "about" && <AboutPage />}
      </main>
    </div>
  );
}

export default App;
