import {PosStatus} from "../../schema/pos-category/enum";

interface ServiceSeedInput {
    defaultAdminId:string
    defaultPosCategoryId1:string
    defaultBrandId1:string
}

export const posCategories = (input:ServiceSeedInput) => [
    {
        id: input.defaultPosCategoryId1,
        name: "Weights",
        brandId: input.defaultBrandId1,
        status: PosStatus.ACTIVE,
        createdById: input.defaultAdminId
    }
]