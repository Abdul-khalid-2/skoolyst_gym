import DataLoader from 'dataloader';
import {map} from 'lodash';
import {In, IsNull} from 'typeorm';

export const createLoaders = (model: any) => {
    return {
        getByGymClassScheduleGroupId: new DataLoader(async (gymClassScheduleGroupIds: any) => {
            const items = await model.repository.find({
                where: {
                    scheduleGroupId: In(gymClassScheduleGroupIds),
                    deletedAt: IsNull(),
                },
            });
            return map(gymClassScheduleGroupIds, (gymClassScheduleGroupId) =>
                items.filter((item: { scheduleGroupId: string }) => item.scheduleGroupId === gymClassScheduleGroupId)
            );
        }),
    };
};
