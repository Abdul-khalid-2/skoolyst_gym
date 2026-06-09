import BaseModel from '../baseModel';
import {OrderPrivateCoachSession as OrderPrivateCoachSessionEntity} from '../../database/entity/OrderPrivateCoachSession';
import {OrderPrivateCoachSessionError, orderSessionsWithInstructorListType, SessionContractBookingType} from './enum';
import {createLoaders} from './loaders';
import {find, isEmpty, map} from 'lodash';
import moment from 'moment-timezone';
import camalCaseKeys from 'camelcase-keys';
import {In} from 'typeorm';
import {openingStatus} from '../../shared/lib/schedule';
import {addRawSQLFilters, getCurrentInstructorIdForFilter, isPTAdmin,} from '../../shared/directives/DataRoleUtils';
import {randomUUID} from 'crypto';
import {PTSessionAttendStatus} from "../attend-session/enum";
import {ServiceType, SessionContractStatus} from "../service/enum";
import {InstructorSessionEventType, PrivateCoachSessionStatus} from "../instructor-session/enum";

export default class OrderPrivateCoachSession extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderPrivateCoachSessionEntity), context);
        this.loaders = createLoaders(this);
    }

    getByQrCode(code: string) {
        return this.repository.findOne({
            where: {
                code,
            },
        });
    }

    getFirstByOrderPrivateCoachId(orderPrivateCoachId: string) {
        return this.repository.findOne({
            where: {
                orderPrivateCoachId,
            },
        });
    }

    async instructorBookedSessions(instructorId: string, forDate: string, timeZoneIdentifier: string) {
        let day;
        if (timeZoneIdentifier) {
            day = moment(forDate).clone().tz(timeZoneIdentifier).day() + 1;
        } else {
            day = moment(forDate).clone().day() + 1;
        }

        const sessions = await this.connection
            .getRepository(OrderPrivateCoachSessionEntity)
            .find({where: {sessionDate: forDate, status: 'ACTIVE', instructorId}, relations: ['customer']});
        return sessions;
    }

    getByCustomerAndInstructorId(customerId: string, instructorId: string) {
        return this.repository.findOne({where: {customerId, instructorId}});
    }

    isAllowedToComment(customerId: string, instructorId: string) {
        return this.repository.findOne({where: {customerId, instructorId, status: In(['ACTIVE', 'CANCELED', 'INIT'])}});
    }

    activeBookingCountForContract(sessionContractId: string) {
        return this.repository.count({where: {sessionContractId, status: 'ACTIVE'}});
    }

    async customersBookedSessionsByServiceId(customerId: string, instructorId: string, serviceId: string) {
        if (!customerId || !instructorId || !serviceId) {
            return [];
        }

        const sessions = camalCaseKeys(
            await this.connection.manager.query(
                `
                select cpcs.* from order_private_coach_sessions cpcs
                inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                where cpcs.instructor_id = $1 and cpcs.service_id = $2 and cpc.customer_id = $3 and cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}'
                order by cpcs.session_date asc, cpcs.open_time asc;`,
                [instructorId, serviceId, customerId]
            )
        );
        return sessions;
    }

    async customerAllBookedSessions(customerId: string, paging: any) {
        if (!customerId) {
            return [];
        }

        let sessions = camalCaseKeys(
            await this.connection.manager.query(
                `
                select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.total_sessions as total_sessions, ser.service_type as service_type, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,i.photo as instructor_image,
                c.currency_code,
                i.services, cpcs.service_id, cpcs.session_contract_id,
                ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
                from order_private_coach_sessions cpcs
                inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                inner join instructors i on i.id = cpcs.instructor_id
                inner join countries c on c.id = cpc.country_id
                inner join services ser on ser.id = cpcs.service_id
                left join brands b on b.id = cpc.brand_id
                left join gyms g on g.id = cpc.gym_id
                where cpc.customer_id = $1 and cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.ACTIVE.toString()}', '${PrivateCoachSessionStatus.CANCELED.toString()}')
                order by cpcs.session_date asc, cpcs.open_time asc ${this.rawPaginator(paging)};`,
                [customerId]
            )
        );

        sessions = map(sessions, (s) => {
            s.instructorName = s.instructorFirstName + ' ' + (s.instructorLastName ? s.instructorLastName : '').trim();

            if (!s.serviceName) {
                s.serviceName = 'Booking';
            }
            return s;
        });

        return sessions;
    }

    async allBookedPTSessions(paging: any, params: any) {
        try {
            const {customerId, instructorId, instructorIds, gymId, sessionContractId, startDate, endDate} = params;
            let ptAdminStr = '';
            if (isPTAdmin(this.context.auth)) {
                ptAdminStr = `and i.admin_id = '${this.context.adminId}'`;
            }

            let customerIdStr = '';
            if (customerId) {
                customerIdStr = `and cpcs.customer_id = '${customerId}'`;
            }
            let instructorIdStr = '';
            if (instructorId) {
                instructorIdStr = `and cpcs.instructor_id = '${instructorId}'`;
            }
            let instructorIdsStr = '';
            if (instructorIds) {
                instructorIdsStr = `and cpcs.instructor_id in (${instructorIds
                    .join(',')
                    .split(',')
                    .map((word: string) => `'${word.trim()}'`)
                    .join(',')})`;
            }
            let sessionContractIdStr = '';
            if (sessionContractId) {
                sessionContractIdStr = `and cpcs.session_contract_id = '${sessionContractId}'`;
            }
            let gymIdStr = '';
            if (gymId) {
                gymIdStr = `and i.gym_id = '${gymId}'`;
            }

            let dateRangeStr = '';
            if (startDate && endDate) {
                dateRangeStr = `and cpcs.session_date >= '${moment(startDate).format(
                    'YYYY-MM-DD'
                )}' and cpcs.session_date <= '${moment(endDate).format('YYYY-MM-DD')}'`;
            }

            // get sql filter experssion :
            const currentInstructorId = getCurrentInstructorIdForFilter(this.context);
            const rolesFilterCondition = currentInstructorId
                ? ' and cpcs.instructor_id =' + "'" + currentInstructorId + "'"
                : ' and ' + (await addRawSQLFilters(this.context, 'i', 'gym_id'));

            let sessions = camalCaseKeys(
                await this.connection.manager.query(
                    `
                    select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.service_type as service_type, ser.total_sessions as total_sessions, b.name as brand_name, g.id as gym_id, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
                    i.services, cpcs.service_id, cpcs.session_contract_id, cpcs.gym_studio_id, cpc.member_ids as member_ids,
                    ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude, ats.status as attend, cpc.payment_status,
                    cpc.message, sc.user_service_pack
                    from order_private_coach_sessions cpcs
                    inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                    inner join instructors i on i.id = cpcs.instructor_id
                    inner join session_contracts sc on sc.id = cpcs.session_contract_id
                    inner join services ser on ser.id = cpcs.service_id
                    left join brands b on b.id = cpc.brand_id
                    left join gyms g on g.id = i.gym_id
                    left join attend_sessions ats on ats.order_private_coach_session_id = cpcs.id
                    where
                    cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}'
                    ${ptAdminStr}
                    ${customerIdStr}
                    ${instructorIdStr}
                    ${instructorIdsStr}
                    ${sessionContractIdStr}
                    ${dateRangeStr}
                    ${gymIdStr}
                    ${rolesFilterCondition}
                    AND sc.status in ('${SessionContractStatus.ACTIVE}', '${SessionContractStatus.CANCELED}')
                    order by cpcs.session_date asc, cpcs.open_time asc;`
                )
            );
            let customerIds = [], gymCustomers: any = [];
            for (const session of sessions) {
                session.isFree = false;
                customerIds.push(session.customerId)
                gymCustomers.push({gymId: session.gymId, userId: session.customerId})
                if (session.serviceType === ServiceType.GROUP_SESSION) {
                    for (const customerId of session.memberIds) {
                        gymCustomers.push({gymId: session.gymId, userId: customerId})
                    }
                }
                if (session.serviceType === ServiceType.GROUP_SESSION) {
                    customerIds = [...customerIds, ...session.memberIds]
                }
                if (session.userServicePack) {
                    session.isFree = true;
                }
            }

            const customers = await this.context.customer.repository.findBy({id: In(customerIds)})
            if (customers) {
                sessions.forEach((session: any) => {
                    let customer = customers.find((e: { id: string }) => e.id === session.customerId)
                    session.customer = {
                        id: customer.id,
                        firstName: customer.firstName,
                        lastName: customer.lastName,
                        fullName: customer.fullName,
                        email: customer.email,
                        phoneCode: customer.phoneCode,
                        phoneNumber: customer.phoneNumber,
                        photo: customer.photo,
                        customerCode: customer.customerCode,
                    };
                    if (session.serviceType === ServiceType.GROUP_SESSION) {
                        session.members = map(session.memberIds, (customerId) => {
                            let customer = customers.find((e: { id: string }) => e.id === customerId)
                            return {
                                id: customerId,
                                firstName: customer.firstName,
                                lastName: customer.lastName,
                                fullName: customer.fullName,
                                photo: customer.photo,
                                customerCode: customer.customerCode,
                            }
                        })
                    }
                });
            }
            sessions = map(sessions, (s) => {
                s.instructorName = s.instructorFirstName + ' ' + (s.instructorLastName ? s.instructorLastName : '').trim();
                if (!s.serviceName) {
                    s.serviceName = 'Booking';
                }
                s.attend = s.attend || PTSessionAttendStatus.BOOKED
                s.attendStatus = s.attend || PTSessionAttendStatus.BOOKED
                return s;
            });
            return sessions;
        } catch (error) {
            console.log('error:', error)
            return []
        }
    }

    async serviceAllBookedPTSession(paging: any, startDate: string, endDate: string, gymIds: any, instructorIds: any) {
        let gymIdsStr = '';
        if (gymIds && gymIds.length > 0) {
            gymIdsStr = `and cpc.gym_id in (${gymIds
                .join(',')
                .split(',')
                .map((word: string) => `'${word.trim()}'`)
                .join(',')})`;
        }

        let dateRangeStr = '';
        if (startDate && endDate) {
            dateRangeStr = `and cpcs.session_date >= '${moment(startDate).format(
                'YYYY-MM-DD'
            )}' and cpcs.session_date <= '${moment(endDate).format('YYYY-MM-DD')}'`;
        }

        let instructorIdsStr = '';
        if (instructorIds && instructorIds.length > 0) {
            instructorIdsStr = `and instructor_id in (${instructorIds
                .join(',')
                .split(',')
                .map((word: string) => `'${word.trim()}'`)
                .join(',')})`;
        }
        let sessions = camalCaseKeys(
            await this.connection.manager.query(
                `
                select cpcs.*, cpcs.status as current_event, cms.first_name "customerFirstName",cms.last_name "customerLastName" ,i.first_name 
                "instructorFirstName", i.last_name "instructorLastName" ,ser.name as service_name, ser.total_sessions as total_sessions, b.name as brand_name, g.id as gym_id, g.name as gym_name,
                i.services, cpcs.service_id, ser.price_per_session, cpcs.session_contract_id, cpcs.gym_studio_id,
                ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude, ats.status as attend, cpc.payment_status,
                cpc.message
                from order_private_coach_sessions cpcs
                inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                inner join instructors i on i.id = cpcs.instructor_id
                inner join services ser on ser.id = cpcs.service_id
                left join brands b on b.id = cpc.brand_id
                left join gyms g on g.id = cpc.gym_id
                left join customers cms on cpcs.customer_id= cms.id
                left join attend_sessions ats on ats.order_private_coach_session_id = cpcs.id
                where
                cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}'
                ${gymIdsStr}
                ${instructorIdsStr}
                ${dateRangeStr}
                order by cpcs.session_date desc, cpcs.open_time asc;`
            )
        );
        sessions = map(sessions, (s) => {
            s.instructorName = s.instructorFirstName + ' ' + (s.instructorLastName ? s.instructorLastName : '').trim();
            if (!s.serviceName) {
                s.serviceName = 'Booking';
            }
            return s;
        });
        return sessions;
    }

    async singleBookedPTSession(bookingId: string) {
        // get sql filter experssion :
        try {
            const currentInstructorId = getCurrentInstructorIdForFilter(this.context);
            const rolesFilterCondition = currentInstructorId
                ? ' and cpcs.instructor_id =' + "'" + currentInstructorId + "'"
                : ' and ' + (await addRawSQLFilters(this.context, 'cpc', 'gym_id'));

            let sessions = camalCaseKeys(
                await this.connection.manager.query(
                    `
                    select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.service_type as service_type, ser.total_sessions as total_sessions, b.name as brand_name, g.id as gym_id, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
                    i.services, cpcs.service_id, cpcs.session_contract_id, cpcs.gym_studio_id, ats.status as attend, cpc.payment_status, cpc.member_ids as member_ids,
                    ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude,
                    cpc.message
                    from order_private_coach_sessions cpcs
                    inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                    inner join instructors i on i.id = cpcs.instructor_id
                    inner join services ser on ser.id = cpcs.service_id
                    left join brands b on b.id = cpc.brand_id
                    left join gyms g on g.id = cpc.gym_id
                    left join attend_sessions ats on ats.order_private_coach_session_id = cpcs.id
                    where
                    cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.ACTIVE.toString()}', '${PrivateCoachSessionStatus.CANCELED.toString()}')
                    and cpcs.id = '${bookingId}'
                    ${rolesFilterCondition}`
                )
            );
            const session = sessions[0]
            if (sessions.length > 0) {
                let customerIds: string[] = [session.customerId], gymCustomers: any = [];
                gymCustomers.push({gymId: session.gymId, userId: session.customerId})
                if (session.serviceType === ServiceType.GROUP_SESSION) {
                    customerIds = [session.customerId, ...session.memberIds]
                    for (const customerId of session.memberIds) {
                        gymCustomers.push({gymId: session.gymId, userId: customerId})
                    }
                }
                const customers = await this.context.customer.repository.findOneBy({id: In(customerIds)})
                sessions = map(sessions, (s) => {
                    s.instructorName = s.instructorFirstName + ' ' + (s.instructorLastName ? s.instructorLastName : '').trim();
                    let customer = customers.find((e: { id: string }) => e.id === s.customerId)
                    if (customer) {
                        s.customer = {
                            id: customer.id,
                            firstName: customer.firstName,
                            lastName: customer.lastName,
                            fullName: customer.fullName,
                            email: customer.email,
                            phoneCode: customer.phoneCode,
                            phoneNumber: customer.phoneNumber,
                            photo: customer.photo,
                        };
                    }
                    if (s.serviceType === ServiceType.GROUP_SESSION) {
                        s.memberIds = map(s.memberIds, (customerId) => {
                            let customer = customers.find((e: { id: string }) => e.id === customerId)
                            return {
                                id: customer.id,
                                firstName: customer.firstName,
                                lastName: customer.lastName,
                                fullName: customer.fullName,
                                photo: customer.photo,
                            }
                        })
                    }
                    if (!s.serviceName) {
                        s.serviceName = 'Booking';
                    }
                    s.attend = s.attend || PTSessionAttendStatus.BOOKED
                    s.attendStatus = s.attend || PTSessionAttendStatus.BOOKED
                    return s;
                });
                return sessions[0];
            } else return {};
        } catch (e) {
            console.log(e)
        }
    }

    async customerSessionsWithInstructor(customerId: string, paging: any, {type}: any) {
        if (!customerId) {
            return [];
        }
        const curDate = moment();
        let cancelledStr = ``;
        let todayStr = ``;
        let prevStr = ``;
        let upcommingStr = ``;
        if (type === orderSessionsWithInstructorListType.CANCELED) {
            cancelledStr = `and cpcs.current_event = '${orderSessionsWithInstructorListType.CANCELED.toString()}'`;
        } else {
            cancelledStr = `and (cpcs.current_event != '${orderSessionsWithInstructorListType.CANCELED.toString()}' or cpcs.current_event is null)`;
        }
        if (type === orderSessionsWithInstructorListType.TODAY) {
            todayStr = `and cpcs.session_date = '${curDate.format('YYYY-MM-DD')}'`;
        }
        if (type === orderSessionsWithInstructorListType.PREVIOUS) {
            prevStr = `and cpcs.session_date < '${curDate.format('YYYY-MM-DD')}'`;
        }
        if (type === orderSessionsWithInstructorListType.UPCOMMING) {
            upcommingStr = `and cpcs.session_date > '${curDate.format('YYYY-MM-DD')}'`;
        }

        let sessions = camalCaseKeys(
            await this.connection.manager.query(
                `
                select cpcs.*, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
                i.services,
                ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
                from customer_private_coach_sessions cpcs
                inner join customer_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
                inner join instructors i on i.id = cpcs.instructor_id
                left join brands b on b.id = cpc.brand_id
                left join gyms g on g.id = cpc.gym_id
                where cpc.customer_id = $1 and cpc.status = 'ACTIVE' and cpcs.status not IN ('INIT')
                ${cancelledStr}
                ${todayStr}
                ${prevStr}
                ${upcommingStr}
                order by cpcs.session_date asc, cpcs.open_time asc;`,
                [customerId]
            )
        );

        sessions = map(sessions, (s) => {
            s.instructorName = s.instructorFirstName + ' ' + (s.instructorLastName ? s.instructorLastName : '').trim();
            const ser = find(s.services, (s1) => s1.id === s.serviceId);

            s.serviceName = ser && ser.name ? ser.name : '';
            if (!s.serviceName && ser) {
                s.serviceName = 'Book ' + ser.totalSessions;
            }

            if (!s.eventType && type === orderSessionsWithInstructorListType.PREVIOUS) {
                s.currentEvent = InstructorSessionEventType.MISSED.toString();
            }

            return s;
        });

        return sessions;
    }

    async rateInstructorSessionValidate(customerId: string, {customerPrivateCoachSessionId, ratingScore}: any) {
        const errors = [];
        let errorMessage = null;
        const data = {
            customerPrivateCoachSessionEntity: await this.context.orderPrivateCoachSession.getById(
                customerPrivateCoachSessionId
            ),
        };

        if (!data.customerPrivateCoachSessionEntity) {
            errors.push(OrderPrivateCoachSessionError.INVALID_SESSION_ID);
        } else {
            if (data.customerPrivateCoachSessionEntity.customerId !== customerId) {
                errors.push(OrderPrivateCoachSessionError.INVALID_SESSION_ID);
            }
        }

        if (Number(ratingScore) > 5) {
            errors.push(OrderPrivateCoachSessionError.INVALID_RATING_SCORE);
        }

        return {errors, data, errorMessage};
    }

    // DON'T USE X -> Depriecated
    async rateInstructorSession(customerId: string, input: any) {
        try {
            const {data, errors, errorMessage} = await this.rateInstructorSessionValidate(customerId, input);

            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {customerPrivateCoachSessionEntity} = data;
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                customerPrivateCoachSessionEntity.ratingScore = input.ratingScore;
                await transactionalEntityManager.save(customerPrivateCoachSessionEntity);
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                throw {message: errors[0]};
            }
            return {success: true, errors, errorMessage};
        } catch (error:any) {
            console.log('error', error);
            return {errorMessage: error.message};
        }
    }

    async sessionContractBookings(customerId: string, paging: any, params: any) {
        try {
            const {timeZoneIdentifier, type, sessionContractId} = params;

            const curDate = moment().tz(timeZoneIdentifier).clone().format('YYYY-MM-DD');
            const weekDay = moment().tz(timeZoneIdentifier).clone().day() + 1;
            let query = ``;
            switch (type) {
                case SessionContractBookingType.PREVIOUS:
                    query = this.previousSql(paging, {customerId, ...{sessionContractId, type, curDate}});
                    break;
                case SessionContractBookingType.TODAY:
                    query = this.todaySQL(paging, {customerId, ...{sessionContractId, type, curDate}});
                    break;
                case SessionContractBookingType.UPCOMING:
                    query = this.upcomingSql(paging, {customerId, ...{sessionContractId, type, curDate}});
                    break;
                case SessionContractBookingType.CANCELED:
                    query = this.canceledSql(paging, {customerId, ...{sessionContractId, type, curDate}});
                    break;
                default:
                    break;
            }

            let sessions = [];

            sessions = camalCaseKeys(await this.connection.manager.query(query));
            sessions = map(sessions, (g) => {
                let os = {};

                g.date = moment(g.sessionDate).format('YYYY-MM-DD');

                g.instructorName = g.instructorFirstName
                    ? g.instructorFirstName.trim() + ' ' + (g.instructorLastName ? g.instructorLastName : '').trim()
                    : '';

                os = {
                    timeZoneIdentifier,
                    closeAllDay: false,
                    openAllDay: g.openAllDay,
                    openTime: g.openTime,
                    openDuration: g.duration,
                };

                const {isOpen, startTime, endTime} = openingStatus(os);
                g.isOpen = isOpen;
                g.startTime = startTime;
                g.endTime = endTime;

                // g.isAttended = false;
                g.isPurchased = true;
                g.isCancellable = true;
                g.isExpired = false;
                g.isAlreadyRatad = false;
                g.isAttendable = false;

                if (g.ratingScore > 0) {
                    g.isAlreadyRatad = true;
                }

                if (type !== SessionContractBookingType.UPCOMING &&
                    g.status === PrivateCoachSessionStatus.ACTIVE &&
                    (g.isPurchased === true && g.isAttended === false)
                ) {
                    g.isAttendable = true;
                }

                if (type === SessionContractBookingType.PREVIOUS ||
                    type === SessionContractBookingType.CANCELED
                ) {
                    g.isCancellable = false;
                }

                return g;
            });

            return sessions;
        } catch (error) {
            console.log('Error: ', error);
            throw error;
        }
    }

    /**
     * Query resolver, to count the attended classes of a customer for a given membership
     * @param params cusomerId and gymId
     * @returns
     */
    async countAttendedPTSessions(params: any) {
        try {
            params = params || {};
            // count attended PTSessions
            const count = await this.connection.manager.query(
                `Select count(*) from (${await this.attendedPTSessionsSql(params)}) as q ;`
            );
            return count[0]?.count || 0;
        } catch (error) {
            console.log('Error: ', error);
            return 0;
        }
    }

    /**
     * Logged In PT booked session counts today/month
     * @param params today/month
     * @returns today/month count
     */
    async bookedPTSessionsCount(params: any) {
        try {
            // count attended PTSessions
            const count = await this.connection.manager.query(
                `Select count(*) from (${await this.bookedPTSessionsSql(params)}) as q;`
            );
            return count[0]?.count || 0;
        } catch (error) {
            console.log('Error: ', error);
            return 0;
        }
    }

    todaySQL(paging: any, {sessionContractId, curDate, customerId}: any) {
        let customerIdStr = '';
        if (customerId) {
            customerIdStr = `and cpcs.customer_id = '${customerId}'`;
        }

        let sessionContractIdStr = '';
        if (sessionContractId) {
            sessionContractIdStr = `and cpcs.session_contract_id = '${sessionContractId}'`;
        }

        let curDateStr = '';
        if (curDate) {
            curDateStr = `and cpcs.session_date = '${curDate}'`;
        }
        return `
    select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.total_sessions as total_sessions, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
    i.services, cpcs.service_id,
    COALESCE(ass.id is not null,false) as is_attended,
    ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
    from order_private_coach_sessions cpcs
    inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
    inner join instructors i on i.id = cpcs.instructor_id
    inner join services ser on ser.id = cpcs.service_id
    left join attend_sessions ass on ass.customer_id = '${customerId}' and ass.status = '${PTSessionAttendStatus.ATTENDED.toString()}' and ass.order_private_coach_session_id = cpcs.id
    left join brands b on b.id = cpc.brand_id
    left join gyms g on g.id = cpc.gym_id
    where
    cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.ACTIVE.toString()}')
    ${customerIdStr}
    ${sessionContractIdStr}
    ${curDateStr}
    order by cpcs.session_date asc, cpcs.open_time asc ${this.rawPaginator(paging)};
    `;
    }

    previousSql(paging: any, {sessionContractId, curDate, customerId}: any) {
        let customerIdStr = '';
        if (customerId) {
            customerIdStr = `and cpcs.customer_id = '${customerId}'`;
        }

        let sessionContractIdStr = '';
        if (sessionContractId) {
            sessionContractIdStr = `and cpcs.session_contract_id = '${sessionContractId}'`;
        }

        let curDateStr = '';
        if (curDate) {
            curDateStr = `and cpcs.session_date < '${curDate}'`;
        }
        return `
    select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.total_sessions as total_sessions, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
    i.services, cpcs.service_id,
    COALESCE(ass.id is not null,false) as is_attended,
    ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
    from order_private_coach_sessions cpcs
    inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
    inner join instructors i on i.id = cpcs.instructor_id
    inner join services ser on ser.id = cpcs.service_id
    left join attend_sessions ass on ass.customer_id = '${customerId}' and ass.status = '${PTSessionAttendStatus.ATTENDED.toString()}' and ass.order_private_coach_session_id = cpcs.id
    left join brands b on b.id = cpc.brand_id
    left join gyms g on g.id = cpc.gym_id
    where
    cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.ACTIVE.toString()}')
    ${customerIdStr}
    ${sessionContractIdStr}
    ${curDateStr}
    order by cpcs.session_date desc, cpcs.open_time desc ${this.rawPaginator(paging)};
    `;
    }

    upcomingSql(paging: any, {sessionContractId, curDate, customerId}: any) {
        let customerIdStr = '';
        if (customerId) {
            customerIdStr = `and cpcs.customer_id = '${customerId}'`;
        }

        let sessionContractIdStr = '';
        if (sessionContractId) {
            sessionContractIdStr = `and cpcs.session_contract_id = '${sessionContractId}'`;
        }

        let curDateStr = '';
        if (curDate) {
            curDateStr = `and cpcs.session_date > '${curDate}'`;
        }
        return `
    select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.total_sessions as total_sessions, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
    i.services, cpcs.service_id,
    COALESCE(ass.id is not null,false) as is_attended,
    ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
    from order_private_coach_sessions cpcs
    inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
    inner join instructors i on i.id = cpcs.instructor_id
    inner join services ser on ser.id = cpcs.service_id
    left join attend_sessions ass on ass.customer_id = '${customerId}' and ass.status = '${PTSessionAttendStatus.ATTENDED.toString()}' and ass.order_private_coach_session_id = cpcs.id
    left join brands b on b.id = cpc.brand_id
    left join gyms g on g.id = cpc.gym_id
    where
    cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.ACTIVE.toString()}')
    ${customerIdStr}
    ${sessionContractIdStr}
    ${curDateStr}
    order by cpcs.session_date asc, cpcs.open_time asc ${this.rawPaginator(paging)};
    `;
    }

    canceledSql(paging: any, {sessionContractId, curDate, customerId}: any) {
        let customerIdStr = '';
        if (customerId) {
            customerIdStr = `and cpcs.customer_id = '${customerId}'`;
        }

        let sessionContractIdStr = '';
        if (sessionContractId) {
            sessionContractIdStr = `and cpcs.session_contract_id = '${sessionContractId}'`;
        }

        let curDateStr = '';
        // show for all dates
        if (curDate && false) {
            curDateStr = `and cpcs.session_date = '${curDate}'`;
        }
        return `
            select cpcs.*, cpcs.status as current_event, ser.name as service_name, ser.total_sessions as total_sessions, b.name as brand_name, g.name as gym_name, i.first_name as instructor_first_name, i.last_name as instructor_last_name,
            i.services, cpcs.service_id,
            COALESCE(ass.id is not null,false) as is_attended,
            ST_X(i.geo_location) as instructor_longitude, ST_Y(i.geo_location) as instructor_latitude
            from order_private_coach_sessions cpcs
            inner join order_private_coaches cpc on cpcs.order_private_coach_id = cpc.id
            inner join instructors i on i.id = cpcs.instructor_id
            inner join services ser on ser.id = cpcs.service_id
            left join attend_sessions ass on ass.customer_id = '${customerId}' and ass.status = '${PTSessionAttendStatus.ATTENDED.toString()}' and ass.order_private_coach_session_id = cpcs.id
            left join brands b on b.id = cpc.brand_id
            left join gyms g on g.id = cpc.gym_id
            where
            cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status IN ('${PrivateCoachSessionStatus.CANCELED.toString()}')
            ${customerIdStr}
            ${sessionContractIdStr}
            ${curDateStr}
            order by cpcs.session_date asc, cpcs.open_time asc ${this.rawPaginator(paging)};`;
    }

    /**
     * Create SQL query to list all attended pt sessions by a customer for a given gym
     * @param params customerId, gymId
     * @returns
     */
    async attendedPTSessionsSql({customerId, gymId}: any) {
        let customerIdStr = customerId ? `and cpcs.customer_id  = '${customerId}'` : '';
        let gymIdStr = gymId ? `and cpc.gym_id  = '${gymId}'` : '';

        // get sql filter experssion :
        const currentInstructorId = getCurrentInstructorIdForFilter(this.context);
        const rolesFilterCondition = currentInstructorId
            ? ' and ' + "'" + currentInstructorId + "'" + ' = cpcs.instructor_id'
            : ' and ' + (await addRawSQLFilters(this.context, 'cpc', 'gym_id'));
        const query = `
            select distinct ats.id
            from  order_private_coach_sessions cpcs,
                  order_private_coaches cpc,
                  attend_sessions ats
            where 
              cpcs.order_private_coach_id = cpc.id
              and ats.customer_id = '${customerId}' 
              and ats.status = '${PTSessionAttendStatus.ATTENDED.toString()}' 
              and ats.order_private_coach_session_id = cpcs.id
              ${gymId ? gymIdStr : rolesFilterCondition}
              ${customerIdStr}
            `;
        return query;
    }

    /**
     * Create SQL query to list all attended pt sessions by a customer for a given gym
     * @param params customerId, gymId
     * @returns
     */
    async bookedPTSessionsSql({type, gymId}: any) {
        const gymIdStr = gymId ? ` and cpc.gym_id  = '${gymId}'` : '';
        let dateStr = '';
        let date;
        if (type === 'TODAY') {
            date = moment().format('YYYY-MM-DD');
            dateStr = ` and cpcs.session_date = '${date}'`;
        } else {
            const sd = moment().startOf('month').format('YYYY-MM-DD');
            const ed = moment().endOf('month').format('YYYY-MM-DD');
            dateStr = ` and cpcs.session_date >= '${sd}' and cpcs.session_date <= '${ed}'`;
        }

        // get sql filter experssion :
        const currentInstructorId = getCurrentInstructorIdForFilter(this.context);
        const rolesFilterCondition = currentInstructorId
            ? ' and ' + "'" + currentInstructorId + "'" + ' = cpcs.instructor_id'
            : ' and ' + (await addRawSQLFilters(this.context, 'cpc', 'gym_id'));
        let query = `
    select instructor_id
    from  order_private_coach_sessions cpcs,
    order_private_coaches cpc
    where
      cpcs.order_private_coach_id = cpc.id
      and cpc.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}' and cpcs.status = '${PrivateCoachSessionStatus.ACTIVE.toString()}'
      ${rolesFilterCondition}
      ${gymIdStr}
      ${dateStr}
    `;
        return query;
    }

    async ptBookingDetails(paging: any, params: any) {
        const {sessionContractId, period} = params
        let sessionDate: string = moment().format('YYYY-MM-DD')
        const sessionContract = await this.context.sessionContract.getOne(sessionContractId)
        if (!sessionContract) {
            return {errorMessage: 'Session contract not found'}
        }
        let query = this.repository.createQueryBuilder('opcs')
            .innerJoinAndSelect('opcs.service', 's')
            .innerJoinAndSelect('opcs.instructor', 'i')
            .leftJoinAndSelect('opcs.attendedSession', 'a')
            .andWhere('opcs.session_contract_id = :sessionContractId', {sessionContractId})
            .andWhere('opcs.status = :status', {status: PrivateCoachSessionStatus.ACTIVE})
        if (period === SessionContractBookingType.PREVIOUS) {
            query.andWhere('opcs.session_date < :sessionDate', {sessionDate})
        } else if (period === SessionContractBookingType.TODAY) {
            query.andWhere('opcs.session_date = :sessionDate', {sessionDate})
        } else if (period === SessionContractBookingType.UPCOMING) {
            query.andWhere('opcs.session_date > :sessionDate', {sessionDate})
        }
        query = this.sort(query, [{alias: 'opcs', field: 'createdAt', order: 'DESC', toSnakeCare: false}]);
        let res: any = await this.paginator(query, paging);
        res.list = res.list.map((e: any) => {
            e.isAttended = !isEmpty(e.attendedSession) && e.attendedSession.some((e: any) => e.status === PTSessionAttendStatus.ATTENDED)
            e.attendStatus = e.attendedSession?.length ? e.attendedSession[0].status : PTSessionAttendStatus.BOOKED
            delete e.attendedSession
            return e
        })
        /**
         * Add leftover dummy records for future booking reference.
         * */
        if (period === SessionContractBookingType.UPCOMING) {
            const entity: any = await this.repository.createQueryBuilder().orderBy("RANDOM()")
                .limit(1)
                .getOne()
            const obj: any = {service: sessionContract.service, status: "INACTIVE", isAttended: false}
            const reservedKeys = Object.keys(obj)
            const keys = Object.keys(entity)
            for (const key of keys) {
                if (!reservedKeys.includes(key)) {
                    obj[key] = null
                }
            }
            for (let i = 0; i < sessionContract.remainingSessions; i++) {
                res.list.push({...obj, id: randomUUID()});
            }
        }
        return res
    }
}
