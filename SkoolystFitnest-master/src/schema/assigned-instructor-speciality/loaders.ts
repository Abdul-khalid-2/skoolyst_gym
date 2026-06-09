import DataLoader from 'dataloader';
import {map} from 'lodash';
import {In} from 'typeorm';

export const createLoaders = (model: any) => {
    return {
        getSpecialitiesByInstructorId: new DataLoader(async (ids: any) => {
            const items = await model.repository.find({
                join: {
                    alias: 'instSpeciality',
                    innerJoinAndSelect: {
                        instructorSpecialityId: 'instSpeciality.instructorSpeciality',
                    },
                },
                where: {instructorId: In(ids)},
            });

            return map(ids, (id) =>
                map(
                    items.filter((item: { instructorId: string }) => item.instructorId === id),
                    (node) => node.instructorSpeciality
                )
            );
        }),
    };
};
