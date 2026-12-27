import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { DISCLAIMER } from "../lib/api";

/** F-10 앱 정보 / 비공식 고지 */
export function AboutPage() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    getVersion().then(setVersion).catch(() => setVersion("-"));
  }, []);

  return (
    <div className="page">
      <header className="page-header">
        <h1>정보</h1>
      </header>

      <section className="card">
        <h2>SC Support Launcher</h2>
        <div className="muted">버전 {version}</div>
      </section>

      <section className="card">
        <h2>비공식 고지</h2>
        <p>{DISCLAIMER}</p>
      </section>

      <section className="card">
        <h2>이 프로그램이 하지 않는 것</h2>
        <ul className="plain-list">
          <li>게임 메모리를 읽거나 쓰지 않습니다.</li>
          <li>게임에 코드를 주입하거나 게임 파일을 수정하지 않습니다.</li>
          <li>Battle.net 통신에 관여하지 않고, 계정 정보를 수집하지 않습니다.</li>
          <li>게임 실행 여부는 프로세스 이름으로만 확인합니다.</li>
        </ul>
      </section>
    </div>
  );
}
