import BaseModel from '../baseModel';
import {PosOrderItem as PosOrderItemEntity} from '../../database/entity/PosOrderItem';
import {createLoaders} from './loaders';

export default class PosOrderItem extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PosOrderItemEntity), context);
        this.loaders = createLoaders(this);
    }

    getAllByPosOrderId(posOrderId: string) {
        return this.repository.find({where: {posOrderId}});
    }
}
