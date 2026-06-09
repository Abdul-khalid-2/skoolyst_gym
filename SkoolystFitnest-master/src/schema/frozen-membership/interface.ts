import {PaymentMethodInput} from "../membership/interfaces";

export interface FreezeInput {
    membershipId: string
    freezeTypeId: string
    freezeDate: Date
    paymentMethod: PaymentMethodInput
    cocCardId?: string
}

export interface FreezeMembershipInput {
    membershipId: string
    freezeTypeId: string
    freezeDate: Date
}