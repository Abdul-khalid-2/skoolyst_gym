import DataLoader from 'dataloader';
import {map} from 'lodash';
import {In} from 'typeorm';

export const createLoaders = (model: any) => {
    return {
        getAdminsByGymId: new DataLoader(async (ids: any) => {
            const items = await model.repository.find({
                join: {
                    alias: 'gymAdmin',
                    innerJoinAndSelect: {
                        adminId: 'gymAdmin.admin',
                    },
                },
                where: {gymId: In(ids)},
            });

            return map(ids, (id) =>
                map(
                    items.filter((item: { gymId: string }) => item.gymId === id),
                    (node) => node.admin
                )
            );
        }),
        getGymsByAdminId: new DataLoader(async (ids: any) => {
            const items = await model.repository.find({
                join: {
                    alias: 'gymAdmin',
                    innerJoinAndSelect: {
                        gymId: 'gymAdmin.gym',
                    },
                },
                where: {adminId: In(ids)},
            });

            return map(ids, (id) =>
                map(
                    items.filter((item: { adminId: string }) => item.adminId === id),
                    (node) => node.gym
                )
            );
        }),
    };
};
