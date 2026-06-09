import {GymClassStatus} from "../../schema/gym-class/enum";

interface GymClassSeedInput {
    defaultAdminId:string
    defaultGymClassId1:string
    defaultGymClassCategoryId1:string
    defaultGymId1:string
    defaultBrandId1:string
}

export const gymClass = (input:GymClassSeedInput) => [
    {
        id: input.defaultGymClassId1,
        name: "Cardio Crush",
        brandId: input.defaultBrandId1,
        gymClassCategoryId: input.defaultGymClassCategoryId1,
        age: {
            from: 13,
            to: 75
        },
        status: GymClassStatus.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    }
]