import DataLoader from 'dataloader';
import { map, find } from 'lodash';
import { In } from 'typeorm';

export const createLoaders = (model: any) => {
  return {
    getAdminsByBrandId: new DataLoader(async (ids: any) => {
      const items = await model.repository.find({
        join: {
          alias: 'brandAdmin',
          innerJoinAndSelect: {
            adminId: 'brandAdmin.admin',
          },
        },
        where: { brandId: In(ids) },
      });

      return map(ids, id =>
        map(
          items.filter((item: { brandId: string }) => item.brandId === id),
          node => node.admin
        )
      );
    }),
    getBrandsByAdminId: new DataLoader(async (ids: any) => {
      const items = await model.repository.find({
        join: {
          alias: 'brandAdmin',
          innerJoinAndSelect: {
            brandId: 'brandAdmin.brand',
          },
        },
        where: { adminId: In(ids) },
      });

      return map(ids, id =>
        map(
          items.filter((item: { adminId: string }) => item.adminId === id),
          node => node.brand
        )
      );
    }),
  };
};
