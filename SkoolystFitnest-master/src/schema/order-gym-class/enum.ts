export const OrderGymClassError = {
  INVALID_GYM_CLASS_ID: 'INVALID_GYM_CLASS_ID',
  INVALID_GYM_STUDIO_ID: 'INVALID_GYM_STUDIO_ID',
  GYM_CLASS_NOT_ACTIVE: 'GYM_CLASS_NOT_ACTIVE',
  SLOT_NOT_AVAILABLE: 'SLOT_NOT_AVAILABLE',
  ALREADY_BOOKED: 'ALREADY_BOOKED',
  INVALID_PAYMENT_METHOD: 'INVALID_PAYMENT_METHOD',
  PAYMENT_PROVIDER_ERROR: 'PAYMENT_PROVIDER_ERROR',
  NOT_AUTHORIZED: 'NOT_AUTHORIZED',
  NOT_EXISTS: 'NOT_EXISTS',
  INVALID_MEMBERSHIP_PLAN_ID: 'INVALID_MEMBERSHIP_PLAN_ID',
  CLASS_NOT_ALLOWED: 'CLASS_NOT_ALLOWED',
  NOT_A_MEMBER: 'NOT_A_MEMBER',
  EXPIRED: 'EXPIRED',
  EXCEPTION: 'EXCEPTION',
  TRANSACTIONAL_EXCEPTION: 'TRANSACTIONAL_EXCEPTION',
  PAYMENT_EXCEPTION: 'PAYMENT_EXCEPTION',
  NOT_ALLOWED: 'NOT_ALLOWED',
  SCHEDULE_NOT_FOUND: 'SCHEDULE_NOT_FOUND',
  INVALID_TIME_SLOT: 'INVALID_TIME_SLOT',
};

export interface ScheduledClassDateRange {
  scheduleGroupId: string
  bookedFor: string
  bookedTill: string
}

export interface AmountBasedOnMembership {
  scheduleGroupId: string
  scheduleId: string
  customerId: string
  bookedFor: string
  bookedTime?: string
  bookedTill?: string|null
  dropInClientPrice: number
  gymMemberClientPrice: any
  membership?:any
}

export interface IsClassBookable {
  scheduleGroupId: string
  scheduleId: string
  customerId: string
  bookedFor: Date
  bookedTill?: Date
  bookedTime: string
}

export interface SlotAllotmentOnDates {
  scheduleGroupId: string
  bookingDates: string[]
}
export interface SlotAllotmentOnDatesAndTimes {
  scheduleGroupId: string
  scheduleId: string
  bookingDates: string[]
  bookingTimes: string[]
}
export interface SlotAllotmentOnDateAndTime {
  scheduleId: string
  bookingDate: string
  bookingTime: string
}

export interface SlotAvailabilityParams {
    dates:string[]
    scheduleIds:string[]
}