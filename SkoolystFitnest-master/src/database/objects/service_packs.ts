import {v4 as uuidv4} from 'uuid';

interface ServicePackSeedInput {
    defaultServiceId1:any
    defaultPaymentPlanId1:any
}

export const servicePacks = (input:ServicePackSeedInput) => [
    {
        id: uuidv4(),
        paymentPlanId: input.defaultPaymentPlanId1,
        serviceId: input.defaultServiceId1,
        serviceQty: 1,
    }
]