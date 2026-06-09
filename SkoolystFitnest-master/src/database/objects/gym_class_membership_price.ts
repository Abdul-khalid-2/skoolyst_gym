interface GymClassMembershipPriceSeedInput {
    defaultGymClassMembershipPriceId1:string
    defaultGymClassScheduleGroupId1:string
}

export const gymClassMembershipPrice = (input:GymClassMembershipPriceSeedInput) => [
    {
        id: input.defaultGymClassMembershipPriceId1,
        scheduleGroupId: input.defaultGymClassScheduleGroupId1,
        price: 65,
    }
]