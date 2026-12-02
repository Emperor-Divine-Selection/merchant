import { mount } from "nsh";

import { SetupPassword } from "../src/pages/SetupPassword";

/** 测试入口：把 token 直接交给设密页，绕过真实 URL。 */
function SetupEntry() {
  return <SetupPassword token="test-token" />;
}

mount(SetupEntry);
