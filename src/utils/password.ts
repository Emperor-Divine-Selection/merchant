/** 后端按 Unicode 字符计数，不用 JS 的 UTF-16 length。 */
export function charCount(value: string): number {
  return Array.from(value).length;
}

/**
 * 校验三个密码字段，返回用户能读的错误；没问题返回 null。
 * 1001/1003/1006/1007 这类服务端错误由调用方处理。
 */
export function passwordChangeProblem(
  oldPassword: string,
  newPassword: string,
  confirmPassword: string,
): string | null {
  if (!oldPassword || !newPassword || !confirmPassword) {
    return "请完整填写三个密码字段";
  }
  if (charCount(newPassword) < 8) {
    return "新密码至少 8 个字符";
  }
  if (charCount(newPassword) > 128) {
    return "新密码最多 128 个字符";
  }
  if (newPassword === oldPassword) {
    return "新密码不能和当前密码相同";
  }
  if (newPassword !== confirmPassword) {
    return "两次输入的新密码不一致";
  }
  return null;
}
