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

type NicknameReply = {
  nickname: string;
};

type AvatarReply = {
  avatar_url: string;
};

/** 改昵称：空串表示清空，后端会回退到 username 显示。 */
export async function updateMerchantNickname(
  nickname: string,
): Promise<string> {
  const envelope = await request<NicknameReply>(
    `${API_PREFIX}/merchant/auth/me`,
    {
      method: "PATCH",
      body: { nickname },
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "更新成功但没有返回昵称");
  }

  return envelope.data.nickname;
}

/** 上传头像：原始图片字节，不是 multipart。 */
export async function uploadMerchantAvatar(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();

  const envelope = await request<AvatarReply>(
    `${API_PREFIX}/merchant/auth/avatar`,
    {
      method: "POST",
      rawBody: bytes,
      contentType: file.type || "application/octet-stream",
    },
  );

  if (envelope.data === null) {
    throw new ApiError(5000, "上传成功但没有返回头像地址");
  }

  return envelope.data.avatar_url;
}

/** 删除头像：成功后显示默认头像。 */
export async function deleteMerchantAvatar(): Promise<void> {
  await request<null>(`${API_PREFIX}/merchant/auth/avatar`, {
    method: "DELETE",
  });
}
