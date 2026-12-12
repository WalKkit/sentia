const key = "sentia-adult-confirmed-v1";

export function rememberAdultConfirmation() {
  try {
    sessionStorage.setItem(key, "yes");
  } catch {
    // 浏览器禁用存储时，当前页面仍可继续体验。
  }
}

export function hasAdultConfirmation(): boolean {
  try {
    return sessionStorage.getItem(key) === "yes";
  } catch {
    return false;
  }
}
