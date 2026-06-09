import BaseModel from '../baseModel';
import { ServicePack as ServicePackEntity } from '../../database/entity/ServicePack';
import Context from '../context';

export default class ServicePack extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(ServicePackEntity), context);
    }

}