import {DifficultyLevel, GymClassStatus} from "../../schema/gym-class/enum";
import moment from "moment"

interface GymClassScheduleGroupSeedInput {
    defaultAdminId:string
    defaultGymId1:string
    defaultGymClassId1:string
    defaultGymClassScheduleGroupId1:string
}

export const gymClassScheduleGroup = (input:GymClassScheduleGroupSeedInput) => [
    {
        id: input.defaultGymClassScheduleGroupId1,
        gymClassId: input.defaultGymClassId1,
        gymId: input.defaultGymId1,
        startDate: new Date(),
        endDate: moment().add(30,'days').toDate(),
        duration: 50,
        spots: 20,
        dropInClient: true,
        gymMemberClient: true,
        dropInClientPrice: 100,
        difficultyLevel: DifficultyLevel.BEGINNER,
        isPrivate: false,
        code: 'b18cfd0f-6113-4046-b8b6-ae8650ff92d1',
        age: {
            from: 13,
            to: 75
        },
        status: GymClassStatus.ACTIVE,
        createdById: input.defaultAdminId,
        lastUpdatedById: input.defaultAdminId
    }
]