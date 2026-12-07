import type { MerchantRole, MerchantStaff } from "../../api/types";
import { StaffPasswordDialog } from "./StaffPasswordDialog";
import { StaffRoleDialog } from "./StaffRoleDialog";
import { StaffStatusDialog } from "./StaffStatusDialog";

export function StaffActionDialogs(props: {
  roleTarget: () => MerchantStaff | null;
  statusTarget: () => MerchantStaff | null;
  passwordTarget: () => MerchantStaff | null;
  roles: () => MerchantRole[];
  onCloseRole: () => void;
  onCloseStatus: () => void;
  onClosePassword: () => void;
  onSaved: () => void;
}) {
  return (
    <>
      {() => {
        const target = props.roleTarget();
        if (target === null) {
          return null;
        }
        return (
          <StaffRoleDialog
            staff={target}
            roles={props.roles}
            onClose={props.onCloseRole}
            onSaved={props.onSaved}
          />
        );
      }}

      {() => {
        const target = props.statusTarget();
        if (target === null) {
          return null;
        }
        return (
          <StaffStatusDialog
            staff={target}
            nextStatus={target.status === "disabled" ? "active" : "disabled"}
            onClose={props.onCloseStatus}
            onSaved={props.onSaved}
          />
        );
      }}

      {() => {
        const target = props.passwordTarget();
        if (target === null) {
          return null;
        }
        return (
          <StaffPasswordDialog
            staff={target}
            onClose={props.onClosePassword}
            onSaved={props.onSaved}
          />
        );
      }}
    </>
  );
}
