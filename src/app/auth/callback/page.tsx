"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/authClient";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { setSessionToken } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const err = params.get("error");
    const session = params.get("session");

    window.history.replaceState(null, "", window.location.pathname);

    if (err) {
      setError(`GitHub 登入失敗：${err}`);
      return;
    }
    if (!session) {
      setError("缺少 Session Token，請重新登入。");
      return;
    }

    setSessionToken(session)
      .then(() => router.replace("/account"))
      .catch(() => setError("驗證帳號資訊失敗，請再試一次。"));
  }, [router, setSessionToken]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center space-y-3">
      <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        {error ? "登入未完成" : "正在完成 GitHub 登入..."}
      </h1>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
