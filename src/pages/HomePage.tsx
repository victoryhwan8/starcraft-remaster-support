import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { api, InstallInfo, DetectedPath, SOURCE_LABEL } from "../lib/api";

interface Props {
  gameRunning: boolean;
}

export function HomePage({ gameRunning }: Props) {
  const [info, setInfo] = useState<InstallInfo | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    api.getInstallInfo().then(setInfo).catch((e) => setMessage({ type: "error", text: String(e) }));
  }, []);

  const run = async (fn: () => Promise<InstallInfo>) => {
    try {
      setInfo(await fn());
      setMessage(null);
    } catch (e) {
      setMessage({ type: "error", text: String(e) });
    }
  };

  const pickStarcraft = async () => {
    const dir = await open({ directory: true, title: "StarCraft 설치 폴더 선택" });
    if (typeof dir === "string") run(() => api.setStarcraftPath(dir));
  };

  const pickBattlenet = async () => {
    const file = await open({
      title: "Battle.net.exe 선택",
      filters: [{ name: "Battle.net", extensions: ["exe"] }],
    });
    if (typeof file === "string") run(() => api.setBattlenetPath(file));
  };

  const launch = async () => {
    setLaunching(true);
    try {
      const via = await api.launchGame();
      setMessage({
        type: "ok",
        text: via === "battlenet" ? "Battle.net으로 게임을 실행했습니다." : "StarCraft Launcher를 실행했습니다.",
      });
    } catch (e) {
      setMessage({ type: "error", text: String(e) });
    } finally {
      setTimeout(() => setLaunching(false), 3000);
    }
  };

  const canLaunch =
    !!info?.supportedOs && !gameRunning && !launching && !!(info.battlenet.path || info.starcraft.path);

  return (
    <div className="page">
      <header className="page-header">
        <h1>홈</h1>
      </header>

      <section className="card hero">
        <div>
          <div className="hero-title">StarCraft: Remastered</div>
          <div className="muted">
            {gameRunning ? "게임이 실행 중입니다." : "Battle.net을 통해 게임을 실행합니다."}
          </div>
        </div>
        <button className="btn-primary" disabled={!canLaunch} onClick={launch}>
          {gameRunning ? "실행 중" : launching ? "실행하는 중…" : "게임 시작"}
        </button>
      </section>

      {info && !info.supportedOs && (
        <div className="notice warn">현재 OS에서는 게임 실행과 경로 자동 탐지를 사용할 수 없습니다. (Windows 전용)</div>
      )}
      {message && <div className={`notice ${message.type === "ok" ? "ok" : "error"}`}>{message.text}</div>}

      <section className="card">
        <h2>설치 경로</h2>
        {info ? (
          <>
            <PathRow
              label="StarCraft 설치 폴더"
              detected={info.starcraft}
              onPick={pickStarcraft}
              onReset={() => run(() => api.setStarcraftPath(null))}
            />
            <PathRow
              label="Battle.net 실행 파일"
              detected={info.battlenet}
              onPick={pickBattlenet}
              onReset={() => run(() => api.setBattlenetPath(null))}
            />
          </>
        ) : (
          <div className="muted">경로를 찾는 중…</div>
        )}
      </section>
    </div>
  );
}

function PathRow({
  label,
  detected,
  onPick,
  onReset,
}: {
  label: string;
  detected: DetectedPath;
  onPick: () => void;
  onReset: () => void;
}) {
  const found = detected.source !== "notFound";
  return (
    <div className="path-row">
      <div className="path-info">
        <div className="path-label">
          {label}
          <span className={`badge ${found ? "badge-ok" : "badge-missing"}`}>{SOURCE_LABEL[detected.source]}</span>
        </div>
        <code className="path-value">{detected.path ?? "경로를 직접 지정해 주세요"}</code>
      </div>
      <div className="path-actions">
        <button className="btn" onClick={onPick}>
          변경
        </button>
        {detected.source === "user" && (
          <button className="btn btn-ghost" onClick={onReset}>
            자동 탐지로
          </button>
        )}
      </div>
    </div>
  );
}
