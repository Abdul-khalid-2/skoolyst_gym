interface FreezeTypeSeedInput {
    defaultFreezeTypeId1:any
    defaultBrandId1:any
    defaultAdminId:any
}

export const freezeTypes = (input:FreezeTypeSeedInput) => [
    {
        id: input.defaultFreezeTypeId1,
        name: '1 week freeze',
        brandId: input.defaultBrandId1,
        price: 50,
        currency: 'PKR',
        numberDays: 7,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    }
]