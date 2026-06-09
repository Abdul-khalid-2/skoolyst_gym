import {ServiceSiteType, ServiceType} from "../../schema/service/enum";

interface ServiceSeedInput {
    defaultAdminId:string
    defaultBrandId1:string
    defaultServiceId1:string
    defaultServiceId2:string
    defaultServiceCategoryId:string
}

export const services = (input:ServiceSeedInput) => [
    {
        id: input.defaultServiceId1,
        name: "MMA Beginner",
        code: "51dfee8a",
        description: "This is a MMA description",
        benefits: [],
        packageFeatures: ["No refund", "Non transferable", "Trainer"],
        extraCost: 0,
        pricePerSession: 45,
        totalCost: 1350,
        serviceValidity: 30,
        cancellationTimeDays: 0,
        cancellationTimeHours: 0,
        cancellationTimeMin: 0,
        offAmount: 0,
        serviceType: ServiceType.SINGLE_SESSION,
        sessionDuration: 30,
        totalSessions: 30,
        groupNumber: 5,
        isBookable: true,
        brandId: input.defaultBrandId1,
        serviceCategoryIds: [input.defaultServiceCategoryId],
        sessionSiteType: ServiceSiteType.ONSITE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-10 12:28:01.979499",
        updatedAt: "2024-07-17 17:10:05.835811",
    },
    {
        id: input.defaultServiceId2,
        name: "Boxing",
        code: "7aaa95fa",
        description: "This is a boxing description",
        benefits: [],
        packageFeatures: ["No refund", "Non transferable", "Trainer"],
        extraCost: 0,
        pricePerSession: 30,
        totalCost: 900,
        serviceValidity: 30,
        cancellationTimeDays: 0,
        cancellationTimeHours: 0,
        cancellationTimeMin: 0,
        offAmount: 0,
        serviceType: ServiceType.GROUP_SESSION,
        sessionDuration: 30,
        totalSessions: 30,
        groupNumber: 5,
        isBookable: true,
        brandId: input.defaultBrandId1,
        serviceCategoryIds: [input.defaultServiceCategoryId],
        sessionSiteType: ServiceSiteType.ONSITE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 17:10:40.788149",
        updatedAt: "2024-07-17 17:10:40.788149"
    }
]