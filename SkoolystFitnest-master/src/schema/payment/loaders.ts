import DataLoader from 'dataloader';
import {map} from 'lodash';
import {In} from 'typeorm';

export const createLoaders = (model: any) => {
    return {
        getByOrderId: new DataLoader(async (orderIds: any) => {
            const items = await model.repository.find({
                where: {orderId: In(orderIds)},
            });
            return map(orderIds, (orderId) => items.filter((item: { orderId: string }) => item.orderId === orderId));
        }),
    };
};
