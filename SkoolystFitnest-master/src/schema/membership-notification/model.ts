import BaseModel from '../baseModel';
import Context from '../context';
import {MembershipNotification as MembershipNotificationEntity} from '../../database/entity/MembershipNotification';

export default class MembershipNotification extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(MembershipNotificationEntity), context);
        this.context = context;
    }
}