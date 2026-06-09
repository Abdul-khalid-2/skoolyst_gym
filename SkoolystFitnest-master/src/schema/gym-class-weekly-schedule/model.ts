// models
import BaseModel from '../baseModel';
// orm entities
import {GymClassWeeklySchedule as GymClassWeeklyScheduleEntity} from '../../database/entity/GymClassWeeklySchedule';
import {createLoaders} from './loaders';

export default class GymClassWeeklySchedule extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(GymClassWeeklyScheduleEntity), context);
        this.loaders = createLoaders(this);
    }

    findByScheduleGroupIdAndDayAndTime(scheduleGroupId: string, day: any, openTime: string) {
        return this.repository.findOne({
            where: {scheduleGroupId, day, openTime},
        });
    }

    findByScheduleGroupId(scheduleGroupId: string) {
        return this.repository.find({
            where: {scheduleGroupId},
        })
    }
}
