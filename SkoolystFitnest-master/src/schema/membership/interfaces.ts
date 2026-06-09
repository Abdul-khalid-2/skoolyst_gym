import {MembershipStatus} from "./enum";
import {Gym} from "../../database/entity/Gym";
import {Customer} from "../../database/entity/Customer";

export interface IHasMembershipQueryResponseData {
    member: boolean;
    error?: string;
}
export interface GetMembershipCodeInput {
    gymName:string
    brandName:string
    prefix:string|null
    membershipPlanId:string
}

export interface PaymentMethodInput {
    paymentScheme: OrderPaymentScheme;
    name: string;
    imageUrl?: string;
    subText?: string;
    sourceId?: string;
}

export enum OrderPaymentScheme {
    // KNET = 'KNET',
    // STC_PAY = 'STC_PAY',
    // MADA = 'MADA',
    // AMEX = 'AMEX',
    CARD = 'CARD',
    // ADD_CARD = 'ADD_CARD',
    // SAVED_CARD = 'SAVED_CARD',
    // APPLE_PAY = 'APPLE_PAY',
    // GOOGLE_PAY = 'GOOGLE_PAY',
    // LAUNCH = 'LAUNCH',
    CASH = 'CASH',
    // FREE_TRIAL = 'FREE_TRIAL',
    ONLINE_TRANSFER = 'ONLINE_TRANSFER',
    CARD_OVER_COUNTER = 'CARD_OVER_COUNTER'
}

export interface PayMembershipPendingAmountInput {
    membershipId: string;
    paymentMethod: PaymentMethodInput;
    cocCardId?: string;
    amount?: number;
    payRemaining?: boolean;
}

export interface GymsWithChampionMembers {
    gymId: string
    status:MembershipStatus[]
    customerId?: string
    forDate?: Date | null
    excludeId?: string[]
}

export interface MembershipsParams {
    gymId: string
    customerId: string
}

export interface CancelMembershipInput {
    membershipId: string
    refundType: RefundType
    refundAmount: number
    note: string
}

export interface ServicePackInput {
    serviceId:string
    instructorId:string
}

export interface RenewMembershipInput {
    membershipId: string
    paymentMethod: PaymentMethodInput;
    cocCardId: string
    servicePacks:[ServicePackInput]
    customAmount: any
    endDate?: Date
}

export enum RefundType {
    NO_REFUND = 'NO_REFUND',
    FULL_REFUND = 'FULL_REFUND',
    CUSTOM = 'CUSTOM'
}

export interface GsMessageInput {
    gym: Gym
    customer?: Customer
    endDate?: Date
}

export interface MembershipFilter {
    gymId: string
    customerId: string
    status?: MembershipStatus
    endingInDays?: number
    endedSinceDays?: number
}