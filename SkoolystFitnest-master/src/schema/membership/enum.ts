export enum MembershipStatus {
    PENDING_PAYMENT = 'PENDING_PAYMENT',
    ACTIVE = 'ACTIVE',
    ENDED = 'ENDED',
    CANCELLED = 'CANCELLED',
    FROZEN = 'FROZEN',
    TERMINATED = 'TERMINATED',
    INACTIVE = 'INACTIVE',
    UPCOMING = 'UPCOMING',
    TRANSFERRED = 'TRANSFERRED',
    RELOCATED = 'RELOCATED'
}

export enum FreezePeriodType {
    WEEK = 'WEEK',
    MONTH = 'MONTH',
    YEAR = 'YEAR'
}

export interface HasMembershipInput {
    gymId: string
    customerId: string
    forDate: string
    excludeId?: string[]
}

export interface AddMembershipAddOns {
    membershipId:string
    paymentPlanId:string
}

export enum MembershipNotificationType {
    EXPIRY_REMINDER = 'EXPIRY_REMINDER'
}

export enum NotificationDeliveryStatus {
    PENDING = 'PENDING',
    DELIVERED = 'DELIVERED',
    FAILED = 'FAILED',
}