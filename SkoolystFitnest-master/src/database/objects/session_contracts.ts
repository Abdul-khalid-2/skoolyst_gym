import moment from "moment"

interface SessionContractSeedInput {
    defaultGymId1:any
    defaultAdminId:any
    defaultServiceId1:any
    defaultServiceId2:any
    defaultSessionContractId1:any
    defaultSessionContractId2:any
    defaultCustomerId1:any
    defaultCustomerId2:any
    defaultInstructorId1:any
}

export const sessionContracts = (input:SessionContractSeedInput) => [
    {
        id: input.defaultSessionContractId1,
        instructorId: input.defaultInstructorId1,
        gymId: input.defaultGymId1,
        customerId: input.defaultCustomerId1,
        startDate: new Date(),
        endDate: moment(new Date()).add(30,'days').format('YYYY-MM-DD HH:mm:ss'),
        serviceId: input.defaultServiceId1,
        isPaid: false,
        isPurchased: false,
        pendingAmount: 0,
        sessionDuration: 30,
        totalSessions: 30,
        totalCost: 1350,
        groupNumber: 0,
        source: "ADMIN",
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 16:39:30.442339",
        updatedAt: "2024-07-17 16:39:30.442339",
        memberIds: []
    },
    {
        id: input.defaultSessionContractId2,
        instructorId: input.defaultInstructorId1,
        gymId: input.defaultGymId1,
        customerId: input.defaultCustomerId1,
        startDate: new Date(),
        endDate: moment(new Date()).add(30,'days').format('YYYY-MM-DD HH:mm:ss'),
        serviceId: input.defaultServiceId2,
        isPaid: false,
        isPurchased: false,
        pendingAmount: 0,
        sessionDuration: 30,
        totalSessions: 30,
        totalCost: 1350,
        groupNumber: 5,
        source: "ADMIN",
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId,
        createdAt: "2024-07-17 17:11:47.478108",
        updatedAt: "2024-07-17 17:11:47.478108",
        memberIds: [input.defaultCustomerId2]
    }
]