import 'reflect-metadata';
import { Status } from "../entity/root/enums";
import { PaymentPlanInterval, PaymentType } from "../../schema/payment-plan/enum";

interface PaymentPlanInput {
    defaultAdminId:any
    defaultBrandId1:any
    defaultPaymentPlanId1:string
    defaultPaymentPlanId2:string
    defaultMembershipPlanId1:string
    defaultMembershipPlanId2:string
}

const date = new Date()

export const paymentPlans = (input:PaymentPlanInput) => [
    {
        id: input.defaultPaymentPlanId1,
        name: 'Basic Plan',
        type: PaymentType.SINGLE,
        price: 125,
        joiningFee: 75,
        recursionDuration: 1,
        recursionPeriod: PaymentPlanInterval.MONTH,
        membershipPlanId: input.defaultMembershipPlanId1,
        hasEndDate: true,
        allowFreeze: true,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        status: Status.ACTIVE,
        createdAt: date,
        updatedAt: date,
    },
    {
        id: input.defaultPaymentPlanId2,
        name: 'Champion Plan',
        type: PaymentType.SINGLE,
        price: 150,
        joiningFee: 75,
        recursionDuration: 1,
        recursionPeriod: PaymentPlanInterval.MONTH,
        membershipPlanId: input.defaultMembershipPlanId2,
        hasEndDate: true,
        allowFreeze: true,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        status: Status.ACTIVE,
        createdAt: date,
        updatedAt: date,
    },
];