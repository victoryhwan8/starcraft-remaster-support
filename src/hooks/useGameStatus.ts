import { useEffect, useState } from "react";
import { api } from "../lib/api";

const POLL_MS = 3000;

/** F-03 게임 실행 여부를 주기적으로 확인 (프로세스 이름만 조회) */
export function useGameRunning(): boolean {
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .isGameRunning()
        .then((r) => alive && setRunning(r))
        .catch(() => alive && setRunning(false));

    check();
    const id = setInterval(check, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return running;
}
