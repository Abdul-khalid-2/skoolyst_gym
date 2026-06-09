import {ROLES} from "../../shared/config";
import {PERMISSIONS} from "../../shared/permissions";
import {brandAdminPermissions} from "../../shared/permissions/brandAdmin";
import {gymAdminPermissions} from "../../shared/permissions/gymAdmin";
import {ptAdminPermissions} from "../../shared/permissions/ptAdmin";

const _rolePermissions = [
    {
        roleId: ROLES.SUPER_ADMIN.ID,
        permissionId: PERMISSIONS.ALL.ID,
    }
]

for (const permissionId of brandAdminPermissions) {
    _rolePermissions.push({roleId: ROLES.BRAND_ADMIN.ID, permissionId})
}

for (const permissionId of gymAdminPermissions) {
    _rolePermissions.push({roleId: ROLES.GYM_ADMIN.ID, permissionId})
}

for (const permissionId of ptAdminPermissions) {
    _rolePermissions.push({roleId: ROLES.PT_ADMIN.ID, permissionId})
}

export const rolePermissions = () => _rolePermissions