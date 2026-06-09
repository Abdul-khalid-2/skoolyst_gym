import 'reflect-metadata';
import { Status } from "../entity/root/enums";

interface MembershipPlanGroupInput {
    defaultAdminId:any
    defaultMembershipPlanGroupId1:any
    defaultMembershipPlanGroupId2:any
    defaultBrandId1:any
}

export const membershipPlanGroups = (input:MembershipPlanGroupInput) => [
    {
        id: input.defaultMembershipPlanGroupId1,
        name: 'Beginner',
        description: 'For weight around 50 - 60kg',
        adminId: input.defaultAdminId,
        brandId: input.defaultBrandId1,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 16:39:30.442339",
        updatedAt: "2024-07-17 16:39:30.442339",
    },
    {
        id: input.defaultMembershipPlanGroupId2,
        name: 'Intermediate',
        description: 'For weight around 60 - 70kg',
        adminId: input.defaultAdminId,
        brandId: input.defaultBrandId1,
        status: Status.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 16:39:30.442339",
        updatedAt: "2024-07-17 16:39:30.442339",
    },
];