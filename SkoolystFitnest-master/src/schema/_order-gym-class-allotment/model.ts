// Models
import BaseModel from '../baseModel';

// Orm entities
import {OrderGymClassAllotment as OrderGymClassAllotmentEntity} from '../../database/entity/OrderGymClassAllotment';

import {createLoaders} from './loaders';
import moment from 'moment-timezone';
import {MoreThanOrEqual} from 'typeorm';

export default class OrderGymClassAllotment extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderGymClassAllotmentEntity), context);
        this.loaders = createLoaders(this);
    }

    getByGymClassScheduleGroupIdAndDate(scheduleGroupId: string, bookedFor: string) {
        return this.repository.findOne({where: {scheduleGroupId, bookedFor}});
    }

    getByGymClassScheduleIdAndDateAndTime(scheduleId: string, bookedFor: string, bookedTime: string) {
        return this.repository.findOne({where: {scheduleId, bookedFor, bookedTime}});
    }

    getByGymClassScheduleGroupId(scheduleGroupId: string) {
        return this.repository.find({where: {scheduleGroupId}, order: {bookedFor: 'ASC'}});
    }

    getFutureAllotmentsByGymClassScheduleId(scheduleId: string) {
        return this.repository.find({where: {scheduleId, bookedFor: MoreThanOrEqual(moment().format('YYYY-MM-DD'))}});
    }
}
