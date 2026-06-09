interface BrandAdminInput {
    defaultBrandId1:string
    defaultBrandId2:string
    defaultBrandAdminId1:string
    defaultBrandAdminId2:string
}

export const brandsAdmins = (input:BrandAdminInput) => [
    {
        brandId: input.defaultBrandId1,
        adminId: input.defaultBrandAdminId1
    },
    {
        brandId: input.defaultBrandId2,
        adminId: input.defaultBrandAdminId2
    },
];