import DataLoader from 'dataloader';
import { map, find } from 'lodash';
import { In } from 'typeorm';

export const createLoaders = (model: any) => {
  return {
    getInstructorSessionsByInstructorId: new DataLoader(async (ids: any) => {
      const items = await model.repository.find({
        where: { instructorId: In(ids) },
      });
      // console.log("sessions: ", items, "\n\n pt id:", ids)

      return map(ids, (id) => items.filter((item: { instructorId: string }) => item.instructorId === id));
    }),
  };
};
