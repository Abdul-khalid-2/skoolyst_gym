// Models
import BaseModel from '../baseModel';

// Orm entities
import {ModifiedGymClassSchedule as ModifiedGymClassScheduleEntity} from '../../database/entity/ModifiedClassSchedule';

import {createLoaders} from './loaders';

export default class ModifiedGymClassSchedule extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(ModifiedGymClassScheduleEntity), context);
        this.loaders = createLoaders(this);
    }

    getByGymClassScheduleIdAndDate(scheduleId: string, modifiedForDate: string) {
        return this.repository.findOne({where: {scheduleId, modifiedForDate}});
    }

    getByGymClassScheduleIdAndDateAndTime(scheduleId: string, modifiedForDate: string, modifiedTime: string) {
        return this.repository.findOne({where: {scheduleId, modifiedForDate, modifiedTime}});
    }
}
