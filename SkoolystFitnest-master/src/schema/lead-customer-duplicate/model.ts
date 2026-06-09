import BaseModel from '../baseModel';
import { LeadCustomerDuplicate as LeadCustomerDuplicateEntity } from '../../database/entity/LeadCustomerDuplicate';
import Context from '../context';

export default class LeadCustomerDuplicate extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(LeadCustomerDuplicateEntity), context);
    }

}