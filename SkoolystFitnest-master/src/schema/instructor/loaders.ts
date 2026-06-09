import DataLoader from 'dataloader';
import {map, find} from 'lodash';
import {In} from 'typeorm';

export const createLoaders = (model: any) => {
  return {
    getByEmail: new DataLoader(async (emails: any) => {
      const items = await model.repository.find({
        where: {email: In(emails)},
      });
      return map(emails, (email) => find(items, {email}));
    }),
    getByContactNumber: new DataLoader(async (contactNumbers: any) => {
      const items = await model.repository.find({
        where: {contactNumber: In(contactNumbers)},
      });
      return map(contactNumbers, (contactNumber) =>
        find(items, {contactNumber})
      );
    }),
    getByEmailAndGym: new DataLoader(async (gyms: any) => {
      const items = await model.repository.find({
          where: {
            email: In(gyms.map((gym: { email: any }) => gym.email)),
            gymId: In(gyms.map((gym: { gymId: any }) => gym.gymId))
          },
      });
      
      return gyms.map(( { email, gymId }: { email: any; gymId: any; }) => {
        return items.find((item: { email: any; gymId: any; }) => item && item.email === email && item.gymId === gymId);
    });
  })

  };
};
