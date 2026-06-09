interface GymAdminInput {
    defaultGymId1:string
    defaultGymId2:string
    defaultGymAdminId1:string
    defaultGymAdminId2:string
    defaultAdminInstructorId1:string
    defaultAdminInstructorId2:string
}

export const gymsAdmins = (input:GymAdminInput) => [
    {
        gymId: input.defaultGymId1,
        adminId: input.defaultGymAdminId1
    },
    {
        gymId: input.defaultGymId1,
        adminId: input.defaultAdminInstructorId1
    },
    {
        gymId: input.defaultGymId1,
        adminId: input.defaultAdminInstructorId2
    },
    {
        gymId: input.defaultGymId2,
        adminId: input.defaultGymAdminId2
    },
];