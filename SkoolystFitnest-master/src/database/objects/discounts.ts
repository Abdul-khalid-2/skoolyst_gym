import {DiscountStatus, DiscountType, DiscountOn} from "../../schema/discount/enum";
import moment from 'moment';

interface DiscountSeedInput {
    defaultDiscountId1:any
    defaultBrandId1:any
    defaultAdminId:any
}

const date = new Date()

export const discounts = (input:DiscountSeedInput) => [
    {
        id: input.defaultDiscountId1,
        name: '10% Services Gift',
        discountOn: DiscountOn.PRIVATE_COACH,
        discountType: DiscountType.PERCENTAGE,
        maxLimit: 200,
        brandId: input.defaultBrandId1,
        forMembers: true,
        forNonMembers: true,
        startDate: new Date(),
        endDate: new Date(moment(date).add(1, 'months').format('YYYY-MM-DD HH:mm:ss')),
        percentage: 10,
        status: DiscountStatus.ACTIVE,
        createdById: input.defaultAdminId,
        createdAt: date,
        updatedAt: date,
    },
]