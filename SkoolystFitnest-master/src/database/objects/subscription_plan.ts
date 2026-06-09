import 'reflect-metadata';
import {SubscriptionPlans} from "../../schema/subscription-plan/enum";

interface SubscriptionPlanInput {
    defaultSubscriptionPlanFreeTrial: string
    defaultSubscriptionPlanStarter: string
    defaultSubscriptionPlanGrowth: string
    defaultSubscriptionPlanPro: string
}

export const subscriptionPlans = (input:SubscriptionPlanInput) => [
    {
        id: input.defaultSubscriptionPlanFreeTrial,
        name: 'Free Trail',
        type: SubscriptionPlans.FREE_TRIAL,
        description: ''
    },
    {
        id: input.defaultSubscriptionPlanStarter,
        name: 'Starter Plan',
        type: SubscriptionPlans.STARTER,
        description: ''
    },
    {
        id: input.defaultSubscriptionPlanGrowth,
        name: 'Growth Plan',
        type: SubscriptionPlans.GROWTH,
        description: ''
    },
    {
        id: input.defaultSubscriptionPlanPro,
        name: 'Pro Plan',
        type: SubscriptionPlans.PROFESSIONAL,
        description: ''
    }
];