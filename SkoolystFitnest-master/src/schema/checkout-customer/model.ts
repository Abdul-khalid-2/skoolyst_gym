// Models
import BaseModel from '../baseModel';

// Orm entities
import {CheckoutCustomer as CheckoutCustomerEntity} from '../../database/entity/CheckoutCustomer';

export default class CheckoutCustomer extends BaseModel {
    repository: any;
    connection: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(CheckoutCustomerEntity), context);
    }
}
