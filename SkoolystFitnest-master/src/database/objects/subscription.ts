import { v4 as uuidv4 } from 'uuid';
import {PaymentPlanInterval} from "../../schema/payment-plan/enum";
import {TimeUtils} from "../../shared/lib/timeUtils";
import {PaymentStatus} from "../../schema/root/enum";
import {SubscriptionPlans} from "../../schema/subscription-plan/enum";

interface SubscriptionSeedInput {
    defaultBrandId1:any
    defaultBrandId2:any
    defaultSubscriptionPaymentPlanProMonthlyId:any
}

const expiryDate = new Date(new Date().getTime() + TimeUtils.recursionTypeToMs(PaymentPlanInterval.YEAR) * 2)
const graceExpiryDate = new Date((expiryDate).getTime() + (TimeUtils.recursionTypeToMs(PaymentPlanInterval.DAY) * 7))

export const subscriptions = (input:SubscriptionSeedInput) => [
    {
        id: uuidv4(),
        name: 'Professional',
        type: SubscriptionPlans.PROFESSIONAL,
        brandId: input.defaultBrandId1,
        subscriptionPaymentPlanId: input.defaultSubscriptionPaymentPlanProMonthlyId,
        price: 165000,
        currencySymbol: 'Rs',
        expiryDate,
        graceExpiryDate,
        duration: 2,
        billingCycle: PaymentPlanInterval.YEAR,
        gymCount: 5,
        membershipCount: null,
        paymentStatus: PaymentStatus.SUCCESS
    },
    {
        id: uuidv4(),
        name: 'Professional',
        type: SubscriptionPlans.PROFESSIONAL,
        brandId: input.defaultBrandId2,
        subscriptionPaymentPlanId: input.defaultSubscriptionPaymentPlanProMonthlyId,
        price: 165000,
        currencySymbol: 'Rs',
        expiryDate,
        graceExpiryDate,
        duration: 2,
        billingCycle: PaymentPlanInterval.YEAR,
        gymCount: 5,
        membershipCount: null,
        paymentStatus: PaymentStatus.SUCCESS
    }
];