import DataLoader from 'dataloader';
import { map } from 'lodash';
import { In } from 'typeorm';

export const createLoaders = (model: any) => {
  return {
    getByGymClassId: new DataLoader(async (gymClassIds: any) => {
      const items = await model.repository.find({
        where: { gymClassId: In(gymClassIds) },
      });
      return map(gymClassIds, (gymClassId) =>
        items.filter((item: { gymClassId: string }) => item.gymClassId === gymClassId)
      );
    }),
  };
};
