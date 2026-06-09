import { ChampionType } from "../../schema/membership-plan/enum";

interface MembershipPlansSeedInput {
    defaultAdminId:any
    defaultAppId1:any
    defaultPaymentPlanId1: string
    defaultPaymentPlanId2: string
    defaultMembershipPlanId1: string
    defaultMembershipPlanId2: string
    defaultMembershipPlanGroupId1: string
}

const date = new Date()

export const membershipPlans = (input:MembershipPlansSeedInput) => [
    {
        id: input.defaultMembershipPlanId1,
        name: "Basic Membership",
        description: "Recognized only within the gym of purchase.",
        groupId: input.defaultMembershipPlanGroupId1,
        isChampion: false,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: date,
        updatedAt: date,
    },
    {
        id: input.defaultMembershipPlanId2,
        name: "Domestic Champion",
        description: "Valid in all gyms.",
        groupId: input.defaultMembershipPlanGroupId1,
        isChampion: true,
        championType: ChampionType.DOMESTIC,
        champAppId: input.defaultAppId1,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: date,
        updatedAt: date,
    }
]