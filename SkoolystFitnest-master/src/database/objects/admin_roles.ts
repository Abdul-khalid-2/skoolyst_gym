interface AdminRolesInput {
    roles:any
    defaultAdminId:string
    defaultBrandAdminId1:string
    defaultBrandAdminId2:string
    defaultGymAdminId1:string
    defaultGymAdminId2:string
    defaultAdminInstructorId1:string
    defaultAdminInstructorId2:string
}

export const adminRoles = (input:AdminRolesInput) => {
    return [
        {
            adminId: input.defaultAdminId,
            roleId: input.roles.superAdmin.id
        },
        {
            adminId: input.defaultBrandAdminId1,
            roleId: input.roles.brandAdmin.id
        },
        {
            adminId: input.defaultBrandAdminId2,
            roleId: input.roles.brandAdmin.id
        },
        {
            adminId: input.defaultGymAdminId1,
            roleId: input.roles.gymAdmin.id
        },
        {
            adminId: input.defaultGymAdminId2,
            roleId: input.roles.gymAdmin.id
        },
        {
            adminId: input.defaultAdminInstructorId1,
            roleId: input.roles.ptAdmin.id
        },
        {
            adminId: input.defaultAdminInstructorId2,
            roleId: input.roles.ptAdmin.id
        },
    ];
};