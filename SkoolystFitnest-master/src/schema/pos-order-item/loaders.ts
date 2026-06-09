import DataLoader from 'dataloader';
import {map, find} from 'lodash';
import {In} from 'typeorm';

export const createLoaders = (model: any) => {
    return {
        getByShortCode: new DataLoader(async (shortCodes: any) => {
            const items = await model.repository.find({
                where: {
                    shortCode: In(shortCodes),
                },
            });
            return map(shortCodes, (shortCode) => find(items, (item) => item.shortCode === shortCode));
        }),
    };
};
