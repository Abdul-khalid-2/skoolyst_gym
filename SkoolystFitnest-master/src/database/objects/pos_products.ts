import {PosStatus} from "../../schema/pos-category/enum";

interface ServiceSeedInput {
    defaultAdminId:string
    defaultGymId1:string
    defaultPosProductId1:string
    defaultPosCategoryId1:string
}

export const posProducts = (input:ServiceSeedInput) => [
    {
        id: input.defaultPosProductId1,
        name: "Red Bull",
        gymId: input.defaultGymId1,
        posCategoryId: input.defaultPosCategoryId1,
        images: ['https://via.placeholder.com/500'],
        sku: 'RB-12',
        quantity: 5,
        price: 100,
        status: PosStatus.ACTIVE,
        createdById: input.defaultAdminId
    }
]