import {DifficultyLevel, GymClassStatus} from "../../schema/gym-class/enum";
import moment from "moment";
import {GenderType} from "../entity/root/enums";

interface GymClassWeeklyScheduleSeedInput {
    defaultAdminId:string
    defaultGymClassScheduleGroupId1:string
    defaultGymClassWeeklyScheduleId1:string
    defaultGymClassWeeklyScheduleId2:string
    defaultGymStudioId1:string
    defaultInstructorId1:string
    defaultInstructorId2:string
}

export const gymClassWeeklySchedule = (input:GymClassWeeklyScheduleSeedInput) => [
    {
        id: input.defaultGymClassWeeklyScheduleId1,
        scheduleGroupId: input.defaultGymClassScheduleGroupId1,
        day: parseInt((moment().format('d')))+1,
        openTime: '02:00:00',
        closeTime: '02:50:00',
        duration: 50,
        closeAllDay: false,
        isPrivate: false,
        gymStudioId: input.defaultGymStudioId1,
        difficultyLevel: DifficultyLevel.BEGINNER,
        gender: GenderType.ANY,
        spots: 20,
        instructorIds: [input.defaultInstructorId1],
        dropInClient: true,
        gymMemberClient: true,
        dropInClientPrice: 10,
        code: 'b18cfd0f-6113-4046-b8b6-ae8650ff92d1',
        status: GymClassStatus.ACTIVE
    },
    {
        id: input.defaultGymClassWeeklyScheduleId2,
        scheduleGroupId: input.defaultGymClassScheduleGroupId1,
        day: parseInt(moment().add(34,'days').format('d')),
        openTime: '03:00:00',
        closeTime: '03:50:00',
        duration: 50,
        closeAllDay: false,
        isPrivate: false,
        gymStudioId: input.defaultGymStudioId1,
        difficultyLevel: DifficultyLevel.BEGINNER,
        gender: GenderType.ANY,
        spots: 20,
        instructorIds: [input.defaultInstructorId2],
        dropInClient: true,
        gymMemberClient: true,
        dropInClientPrice: 10,
        code: 'b18cfd0f-6113-4046-b8b6-ae8650ff92d2',
        status: GymClassStatus.ACTIVE
    },
]