import BaseModel from "../baseModel";
import Context from "../context";
import {GymQrSession as GymQrSessionEntity} from "../../database/entity/GymQrSession";
import {PagingInterface} from "../../interfaces";
import {accessRulesByRoleHierarchy} from "../../shared/directives/DataRoleUtils";
import {GymQrFilterInterface, GymQrSessionState, GymQrSessionType, SaveGymQrSessionInput} from "./interface";
import {GymError} from "../gym/enum";
import moment from "moment";

export default class GymQrSession extends BaseModel {
    repository: any;
    connection: any;

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(GymQrSessionEntity), context);
    }

    /**
     * List of gym-qr-sessions on admin role.
     * */
    async index(paging:PagingInterface, params: GymQrFilterInterface) {
        if (!(await accessRulesByRoleHierarchy(this.context, { gymId: params.gymId }))) {
            return this.formatErrors([GymError.NOT_ALLOWED], 'Permission denied');
        }
        let query = this.repository.createQueryBuilder('gqr');
        query.leftJoinAndSelect('gqr.customer', 'c')
            .leftJoinAndSelect('gqr.admin', 'a')
            .orderBy('gqr.bioDate','DESC')
            .addOrderBy('gqr.checkIn','DESC')
        query = this.resolveParamsToFilters(query, params)
        return this.paginator(query, paging)
    }

    resolveParamsToFilters(query: any, params:GymQrFilterInterface) {
        const { adminId, customerId, startDate, endDate, gymId } = params
        if(gymId){
            query.andWhere('gqr.gym_id = :gymId ', { gymId })
        }
        if(customerId){
            query.andWhere('gqr.customer_id = :customerId ', { customerId })
        }
        if(adminId){
            query.andWhere('gqr.admin_id = :adminId ', { adminId })
        }
        if(startDate){
            query.andWhere(`gqr.bio_date >= :startDate`,{startDate: moment(startDate).startOf('day').format('YYYY-MM-DD')})
        }
        if(endDate){
            query.andWhere(`gqr.bio_date <= :endDate`,{endDate: moment(endDate).endOf('day').format('YYYY-MM-DD')})
        }
        return query;
    }

    /**
     * Save multiple customer attendance using provided datetime
     * */
    async save(input: SaveGymQrSessionInput) {
        const { gymId } = input;
        if (!(await accessRulesByRoleHierarchy(this.context, { gymId }))) {
            return this.formatErrors([GymError.NOT_ALLOWED], 'Permission denied');
        }
        return this.store(input)
    }

    async store(input: SaveGymQrSessionInput) {
        const { gymId, bioDate, bioTime, adminIds, customerIds, type, state } = input;
        const sessionsToSave: GymQrSessionEntity[] = [];
        try{
            const setTimeByState = (session: GymQrSessionEntity) => {
                switch (state) {
                    case GymQrSessionState.CHECK_IN:
                        session.checkIn = bioTime;
                        break;
                    case GymQrSessionState.CHECK_OUT:
                        session.checkOut = bioTime;
                        break;
                    case GymQrSessionState.OVERTIME_IN:
                        session.overtimeIn = bioTime;
                        break;
                    case GymQrSessionState.OVERTIME_OUT:
                        session.overtimeOut = bioTime;
                        break;
                }
            };

            // ==== CUSTOMER ATTENDANCE ====
            if (customerIds?.length) {
                const existingCustomerSessions = await this.repository.find({
                    where: customerIds.map(customerId => ({
                        gymId,
                        customerId,
                        bioDate,
                    })),
                });

                const customerSessionMap = new Map<string, GymQrSessionEntity>();
                for (const session of existingCustomerSessions) {
                    if (session.customerId) customerSessionMap.set(session.customerId, session);
                }

                for (const customerId of customerIds) {
                    let session:any = customerSessionMap.get(customerId);

                    if (!session) {
                        session = this.repository.create({
                            customerId,
                            gymId,
                            bioDate,
                            type: type || GymQrSessionType.MANUAL,
                        });
                    }

                    session.type = session.type || type || GymQrSessionType.MANUAL;
                    session.state = state;
                    setTimeByState(session);
                    sessionsToSave.push(session);
                }
            }

            // ==== ADMIN ATTENDANCE ====
            if (adminIds?.length) {
                const existingAdminSessions = await this.repository.find({
                    where: adminIds.map(adminId => ({
                        gymId,
                        adminId,
                        bioDate,
                    })),
                });

                const adminSessionMap = new Map<string, GymQrSessionEntity>();
                for (const session of existingAdminSessions) {
                    if (session.adminId) adminSessionMap.set(session.adminId, session);
                }

                for (const adminId of adminIds) {
                    let session:any = adminSessionMap.get(adminId);

                    if (!session) {
                        session = this.repository.create({
                            adminId,
                            gymId,
                            bioDate,
                            type: type || GymQrSessionType.MANUAL,
                        });
                    }

                    session.type = session.type || type || GymQrSessionType.MANUAL;
                    session.state = state;
                    setTimeByState(session);
                    sessionsToSave.push(session);
                }
            }

            if (sessionsToSave.length > 0) {
                await this.repository.save(sessionsToSave);
            }

            return {
                status: true,
                saved: sessionsToSave.length,
            };
        } catch (e) {}
    }

}