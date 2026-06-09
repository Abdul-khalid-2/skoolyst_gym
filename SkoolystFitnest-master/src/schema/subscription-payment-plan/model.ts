import {Connection} from 'typeorm';
import BaseModel from '../baseModel';
import Context from '../context';
import {SubscriptionPaymentPlan as SubscriptionPaymentPlanEntity} from '../../database/entity/SubscriptionPaymentPlan';
import {createLoaders} from "../session-contract/loaders";

export default class SubscriptionPaymentPlan extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: Connection, context: Context) {
        super(connection, connection.getRepository(SubscriptionPaymentPlanEntity), context);
        this.loaders = createLoaders(this);
    }

}
