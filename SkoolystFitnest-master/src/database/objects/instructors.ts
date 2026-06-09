import {GenderType} from "../entity/root/enums";

interface InstructorSeedInput {
    defaultAdminId:string
    defaultGymId1:string
    defaultInstructorId1:string
    defaultInstructorId2:string
    defaultBrandId1:string
    defaultCountryId:string
    defaultAdminInstructorId1:string
    defaultAdminInstructorId2:string
}

export const instructors = (input:InstructorSeedInput) => [
    {
        id: input.defaultInstructorId1,
        firstName: "Victor",
        lastName: "Lake",
        email: "victorlake@skoolystfitnest.app",
        gender: GenderType.MALE,
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        brandId: input.defaultBrandId1,
        gymId: input.defaultGymId1,
        adminId: input.defaultAdminInstructorId1,
        isInstructor: true,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 12:27:08.298874",
        updatedAt: "2024-07-17 12:27:08.298874"
    },
    {
        id: input.defaultInstructorId2,
        firstName: "Carl",
        lastName: "Johnson",
        email: "carljohnson@skoolystfitnest.app",
        gender: GenderType.MALE,
        phoneCode: '92',
        phoneNumber: '3322278636',
        countryId: input.defaultCountryId,
        brandId: input.defaultBrandId1,
        gymId: input.defaultGymId1,
        adminId: input.defaultAdminInstructorId2,
        isInstructor: true,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 12:22:27.075405",
        updatedAt: "2024-07-17 12:22:27.075405"
    }
]
