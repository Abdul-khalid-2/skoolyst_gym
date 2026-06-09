import {Connection} from 'typeorm';
import BaseModel from '../baseModel';
import Context from '../context';
import {SubscriptionPlanPermission as SubscriptionPlanPermissionEntity} from '../../database/entity/SubscriptionPlanPermission';
import {createLoaders} from "../session-contract/loaders";

export default class SubscriptionPlanPermission extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(SubscriptionPlanPermissionEntity), context);
        this.loaders = createLoaders(this);
    }

}
