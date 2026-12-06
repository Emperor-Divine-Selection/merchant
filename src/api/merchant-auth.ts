import { ApiError, API_PREFIX, request } from "./client";
import type { MerchantMe } from "./types";

/**
 * 探测当前商户登录态。
 * 1002 表示未登录 / 失效 / 跨端，是正常状态，返回 null；
 * 其它错误继续往上抛。
 */
export async function fetchMerchantMe(): Promise<MerchantMe | null> {
  try {
    const envelope = await request<MerchantMe>(
      `${API_PREFIX}/merchant/auth/me`,
    );
    return envelope.data;
  } catch (error) {
    if (error instanceof ApiError && error.code === 1002) {
      return null;
    }
    throw error;
  }
}

/**
 * 用邀请邮件里的 token 设置密码。
 * 成功不自动登录；1006（token 已用 / 失效）等错误由页面处理。
 */
export async function setupPassword(
  token: string,
  password: string,
): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/auth/setup-password`, {
    method: "POST",
    body: { token, password },
  });
}

/**
 * 商户登录。成功时只返回 code:0，凭据在 Set-Cookie 里；
 * 1001 / 1002 / 1007 等业务错误继续往上抛，由登录页决定怎么显示。
 */
export async function loginMerchant(
  username: string,
  password: string,
): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/auth/login`, {
    method: "POST",
    body: { username, password },
  });
}

/**
 * 商户登出。服务端幂等：token 有效无效都返回成功并清 Cookie。
 * 请求失败时调用方仍应清本地登录态，但要知道 Cookie 可能还在。
 */
export async function logoutMerchant(): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/auth/logout`, {
    method: "POST",
  });
}

/**
 * 修改密码。成功后服务端清 Cookie 并踢掉所有 session，
 * 前端应回到登录页，用新密码重新登录。
 */
export async function changeMerchantPassword(
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/auth/password`, {
    method: "POST",
    body: { old_password: oldPassword, new_password: newPassword },
  });
}
