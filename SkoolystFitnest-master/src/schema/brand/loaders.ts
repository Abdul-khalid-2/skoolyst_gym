import DataLoader from 'dataloader';
import { map, find } from 'lodash';
import { In } from 'typeorm';

export const createLoaders = (model: any) => {
  return {
    getByEmail: new DataLoader(async (emails: any) => {
      emails = emails.map((e:string) => e.toLowerCase())
      const items = await model.repository.find({
        where: { email: In(emails) },
      });
      return map(emails, (email) => find(items, { email: email.toLowerCase() }));
    }),
    getByContactNumber: new DataLoader(async (contactNumbers: any) => {
      const items = await model.repository.find({
        where: { contactNumber: In(contactNumbers) },
      });
      return map(contactNumbers, (contactNumber) => find(items, { contactNumber }));
    }),
  };
};
