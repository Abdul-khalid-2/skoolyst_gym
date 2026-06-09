import {GenderType, Status} from "../entity/root/enums";
import {AdminType} from "../../schema/admin/enum";

interface AdminInput {
    passwordHash:string
    defaultAdminId:string
    defaultAdminInstructorId1:string
    defaultAdminInstructorId2:string
    defaultBrandAdminId1:string
    defaultBrandAdminId2:string
    defaultGymAdminId1:string
    defaultGymAdminId2:string
    defaultInstructorId1:string
    defaultInstructorId2:string
}

export const admins = async (input:AdminInput) => [
    {
        id: input.defaultAdminId,
        firstName: 'SkoolystFitness',
        lastName: '',
        gender: GenderType.MALE,
        email: 'support@skoolystfitnest.com',
        adminType: AdminType.GLOBAL,
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3322278636',
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        isSysAdmin: true
    },
    {
        id: input.defaultBrandAdminId1,
        firstName: 'Brand',
        lastName: 'Admin',
        gender: GenderType.MALE,
        adminType: AdminType.BRAND,
        email: 'brand@admin.xyz',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3332258331',
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultBrandAdminId2,
        firstName: 'Brand2',
        lastName: 'Admin',
        gender: GenderType.MALE,
        adminType: AdminType.BRAND,
        email: 'brand2@admin.xyz',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3360813343',
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultGymAdminId1,
        firstName: 'Gym',
        lastName: 'Admin',
        gender: GenderType.FEMALE,
        adminType: AdminType.BRANCH,
        email: 'gym@admin.xyz',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3310343343',
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultGymAdminId2,
        firstName: 'Gym2',
        lastName: 'Admin',
        gender: GenderType.FEMALE,
        adminType: AdminType.BRANCH,
        email: 'gym2@admin.xyz',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3320001234',
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultAdminInstructorId1,
        firstName: 'Victor',
        lastName: 'Lake',
        gender: GenderType.MALE,
        adminType: AdminType.BRANCH,
        email: 'victorlake@skoolystfitnest.app',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3320001236',
        isInstructor: true,
        instructorId: input.defaultInstructorId1,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
    {
        id: input.defaultAdminInstructorId2,
        firstName: 'Carl',
        lastName: 'Johnson',
        gender: GenderType.RATHER_NOT_SAY,
        adminType: AdminType.BRANCH,
        email: 'carljohnson@skoolystfitnest.app',
        password: input.passwordHash,
        phoneCode: '92',
        phoneNumber: '3320001235',
        isInstructor: true,
        instructorId: input.defaultInstructorId2,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
    },
]