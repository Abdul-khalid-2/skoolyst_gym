import BaseModel from '../baseModel';
import {InstructorSession as InstructorSessionEntity} from '../../database/entity/InstructorSession';
import { OrderPrivateCoachSession as OrderPrivateCoachSessionEntity } from '../../database/entity/OrderPrivateCoachSession';
import { createLoaders } from './loaders';
import { PrivateCoachSessionStatus } from "./enum";
import { map, filter, find } from 'lodash';
import moment from 'moment-timezone';

export default class InstructorSession extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(InstructorSessionEntity), context);
        this.loaders = createLoaders(this);
    }

    async instructorAvailableSessions(instructorId: string, forDate: string, timeZoneIdentifier: string) {
        let day;

        if (timeZoneIdentifier) {
            day = moment(forDate).clone().tz(timeZoneIdentifier).day() + 1;
            forDate = moment(forDate).clone().tz(timeZoneIdentifier).format('YYYY-MM-DD');
        } else {
            day = moment(forDate).clone().day() + 1;
            forDate = moment(forDate).clone().format('YYYY-MM-DD');
        }
        const bookedSessions = map(
            await this.connection
                .getRepository(OrderPrivateCoachSessionEntity)
                .find({ where: { sessionDate: forDate, status: PrivateCoachSessionStatus.ACTIVE, instructorId } }),
            (bs: any) => {
                bs.day = day = moment(bs.sessionDate).clone().day() + 1;
                return bs;
            }
        );

        const bookedAlready = (day: number, openTime: string) => {
            return find(bookedSessions, (bs: any) => bs.day === day && bs.openTime === openTime);
        };

        const sessions = map(
            filter(await this.repository.find({ where: { instructorId, day }, payment: { openTime: 'ASC' } }), (s: any) => {
                return !bookedAlready(s.day, s.openTime);
            }),
            (s) => {
                s.forDate = forDate;
                return s;
            }
        );

        return sessions;
        return []
    }

    async availableSessions(instructorId: string, forDate: string, countryId: string) {
        const country = await this.context.country.getById(countryId);
        let day;
        if (country) {
            day = moment(forDate).clone().tz(country.timeZoneIdentifier).day() + 1;
        } else {
            day = moment(forDate).clone().day() + 1;
        }
        const sessions = await this.instructorAvailableSessions(instructorId, forDate, country.timeZoneIdentifier);
        return sessions;
    }
}
