import BaseModel from '../baseModel';
import { OrderPayment as OrderPaymentEntity } from '../../database/entity/OrderPayment';
import { createLoaders } from './loaders';

export default class OrderPayment extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderPaymentEntity), context);
        this.loaders = createLoaders(this);
    }

    async save(model: OrderPaymentEntity) {
        try {
            await this.connection.manager.save(model);
            return true;
        } catch (error: any) {
            return {errors: [error.message]};
        }
    }
}

