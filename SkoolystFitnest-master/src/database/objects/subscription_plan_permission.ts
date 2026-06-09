import {brandAdminPermissions} from "../../shared/permissions/brandAdmin";
import {PERMISSIONS} from "../../shared/permissions";

interface SubscriptionPlanPermissionInput {
    defaultSubscriptionPlanFreeTrial: string
    defaultSubscriptionPlanStarter: string
    defaultSubscriptionPlanGrowth: string
    defaultSubscriptionPlanPro: string
}

export const subscriptionPlanPermission = (input:SubscriptionPlanPermissionInput) => {
    const permissions = []

    /**
    * Brand admin has full-permissions, give full-access to
    * Free-trial and Pro plan
    * */
    for (const brandAdminPermission of brandAdminPermissions) {
        permissions.push({
            subscriptionPlanId: input.defaultSubscriptionPlanFreeTrial,
            permissionId: brandAdminPermission,
        })
        permissions.push({
            subscriptionPlanId: input.defaultSubscriptionPlanPro,
            permissionId: brandAdminPermission,
        })
    }

    /**
    * Starter Permission
    * */
    const starterPermissions = [
        PERMISSIONS.BRAND.VIEW.ID,
        PERMISSIONS.BRAND.UPDATE.ID,
        PERMISSIONS.BRAND.DELETE.ID,

        PERMISSIONS.GYM.CREATE.ID,
        PERMISSIONS.GYM.UPDATE.ID,
        PERMISSIONS.GYM.VIEW.ID,
        PERMISSIONS.GYM.DELETE.ID,

        PERMISSIONS.LEAD.UPSERT.ID,
        PERMISSIONS.LEAD.VIEW.ID,
        PERMISSIONS.LEAD.DELETE.ID,

        PERMISSIONS.CUSTOMER.UPSERT.ID,
        PERMISSIONS.CUSTOMER.VIEW.ID,

        PERMISSIONS.ADMIN.UPSERT.ID,
        PERMISSIONS.ADMIN.VIEW.ID,
        PERMISSIONS.ADMIN.DELETE.ID,

        PERMISSIONS.MEMBERSHIP_PLAN_GROUP.UPSERT.ID,
        PERMISSIONS.MEMBERSHIP_PLAN_GROUP.VIEW.ID,
        PERMISSIONS.MEMBERSHIP_PLAN_GROUP.DELETE.ID,

        PERMISSIONS.MEMBERSHIP_PLAN.UPSERT.ID,
        PERMISSIONS.MEMBERSHIP_PLAN.VIEW.ID,
        PERMISSIONS.MEMBERSHIP_PLAN.DELETE.ID,

        PERMISSIONS.PAYMENT_PLAN.UPSERT.ID,
        PERMISSIONS.PAYMENT_PLAN.VIEW.ID,
        PERMISSIONS.PAYMENT_PLAN.DELETE.ID,

        PERMISSIONS.PAYMENTS.VIEW.ID,

        PERMISSIONS.DISCOUNT.UPSERT.ID,
        PERMISSIONS.DISCOUNT.VIEW.ID,
        PERMISSIONS.DISCOUNT.DELETE.ID,

        PERMISSIONS.MEMBERSHIP.LIST.ID,
        PERMISSIONS.MEMBERSHIP.PURCHASE.ID,
        PERMISSIONS.MEMBERSHIP.CANCEL.ID,
        PERMISSIONS.MEMBERSHIP.TRANSFER.ID,
        PERMISSIONS.MEMBERSHIP.FREEZE.ID,
        PERMISSIONS.MEMBERSHIP.UNFREEZE.ID,

        PERMISSIONS.GYM_QR_SESSION.UPSERT.ID,
        PERMISSIONS.GYM_QR_SESSION.VIEW.ID,

        PERMISSIONS.EXPENSE.VIEW.ID,
        PERMISSIONS.EXPENSE.UPSERT.ID,
        PERMISSIONS.EXPENSE.DELETE.ID,
    ]
    for (const starterPermission of starterPermissions) {
        permissions.push({
            subscriptionPlanId: input.defaultSubscriptionPlanStarter,
            permissionId: starterPermission,
        })
    }

    const growthPermissions = [
        ...starterPermissions,

        PERMISSIONS.INSTRUCTOR.UPSERT.ID,
        PERMISSIONS.INSTRUCTOR.VIEW.ID,
        PERMISSIONS.INSTRUCTOR.DELETE.ID,

        PERMISSIONS.SERVICE.UPSERT.ID,
        PERMISSIONS.SERVICE.VIEW.ID,
        PERMISSIONS.SERVICE.DELETE.ID,

        PERMISSIONS.SESSION_CONTRACT.UPSERT.ID,
        PERMISSIONS.SESSION_CONTRACT.VIEW.ID,
        PERMISSIONS.SESSION_CONTRACT.DELETE.ID,
        PERMISSIONS.SESSION_CONTRACT.PAY.ID,
        PERMISSIONS.SESSION_CONTRACT.BOOK.ID,

        PERMISSIONS.PT_COMMISSION.VIEW.ID,
        PERMISSIONS.PT_COMMISSION.UPSERT.ID,
        PERMISSIONS.PT_COMMISSION_REPORT.VIEW.ID
    ]

    for (const growthPermission of growthPermissions) {
        permissions.push({
            subscriptionPlanId: input.defaultSubscriptionPlanGrowth,
            permissionId: growthPermission,
        })
    }

    return permissions
}

