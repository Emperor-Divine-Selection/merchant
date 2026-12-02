import { signal, UrlScheme } from "nsh";

export interface Location {
  /** 路径，去掉末尾斜杠，例如 "/setup"。 */
  path: string;
  /** URL 查询串里的 token；没有就是 null。 */
  token: string | null;
}

function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function readLocation(): Location {
  const url = UrlScheme.url();
  if (url === null) {
    return { path: "/", token: null };
  }

  try {
    // 第二个参数只用于解析相对地址；native 平台的地址可能不是绝对 URL
    const parsed = new URL(url, "http://localhost");
    return {
      path: normalizePath(parsed.pathname),
      token: parsed.searchParams.get("token"),
    };
  } catch {
    return { path: "/", token: null };
  }
}

const location = signal<Location>(readLocation());

let listening = false;

/** 开始监听浏览器的前进 / 后退；重复调用无副作用。 */
export function startLocation(): void {
  if (listening) {
    return;
  }
  listening = true;

  UrlScheme.on("change", () => {
    location.set(readLocation());
  });
}

/**
 * 切换地址。
 * 默认 replace：设密成功跳登录时，不希望 token 留在历史记录里。
 */
export function go(path: string, options?: { push?: boolean }): void {
  UrlScheme.setUrl(path, { history: options?.push ? "push" : "replace" });
  location.set(readLocation());
}

export { location };
