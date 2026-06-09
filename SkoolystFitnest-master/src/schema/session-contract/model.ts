// models
import BaseModel from '../baseModel';
// orm entities
import {SessionContract as SessionContractEntity} from '../../database/entity/SessionContract';
import {SessionContractError} from './enum';
import {createLoaders} from './loaders';
import {isEmpty, groupBy, find, sortBy, filter, uniq, map} from 'lodash';
import moment from 'moment';
import camalCaseKeys from 'camelcase-keys';
import {accessRulesByRoleHierarchy, addQueryBuilderFiltersForInstructors, addRawSQLFilterForBrands, addRawSQLFilters} from '../../shared/directives/DataRoleUtils';
import {Brackets, In} from 'typeorm';
import Context from '../context';
import {PrivateCoachSessionStatus} from "../instructor-session/enum";
import {ServiceError, ServiceType, SessionContractStatus} from "../service/enum";
import {PTSessionAttendStatus} from "../attend-session/enum";
import {DashboardStatsInput} from "../admin/interfaces";

export default class SessionContract extends BaseModel {
    repository: any;
    connection: any;
    loaders: {};

    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(SessionContractEntity), context);
        this.loaders = createLoaders(this);
    }

    async resolveParamsToFilters(
        query: any,
        params: {
            customerId?: string;
            brandId?: string;
            instructorId?: string;
            instructorIds?: [string];
            status?: string;
            isPaid?: boolean;
            type?: string;
            buyerOnly?: boolean;
            hideSessionPacks?: boolean;
        }
    ) {
        params = params || {};
        if (params.status) {
            query.andWhere('sc.status = :status');
        }

        if (params.customerId) {
            if (params.buyerOnly === true) {
                query.andWhere('sc.customer_id = :customerId')
            } else {
                query.andWhere(new Brackets(query => {
                    query.where('sc.customer_id = :customerId')
                        //.orWhere(`:customerId = ANY(member_ids)`)
                }));
            }
        }
        if (params.hideSessionPacks) {
            query.andWhere('sc.user_service_pack is null');
        }
        if (params.brandId) {
            query.andWhere('s.brand_id = :brandId');
        }

        if (params.instructorId) {
            query.andWhere('sc.instructor_id = :instructorId');
        }

        if (params.instructorId) {
            query.andWhere('sc.instructor_id = :instructorId');
        }

        if (params.instructorIds) {
            query.andWhere('sc.instructor_id IN (:...instructorIds)');
        }

        if (params.isPaid === true || params.isPaid === false) {
            query.andWhere('sc.is_paid = :isPaid');
        }

        if (params.type) {
            let sd: string, ed: string
            if (params.type === 'TODAY') {
                sd = moment().startOf('day').format('YYYY-MM-DD HH:mm:ss');
                ed = moment().endOf('day').format('YYYY-MM-DD HH:mm:ss');
            } else {
                sd = moment().startOf('month').format('YYYY-MM-DD HH:mm:ss');
                ed = moment().endOf('month').format('YYYY-MM-DD HH:mm:ss');
            }
            query.andWhere(`sc.created_at >= '${sd}'`);
            query.andWhere(`sc.created_at <= '${ed}'`);
            // query.andWhere('sc.is_paid = true');
        }

        // get sql filter experssion :
        const rolesFilterCondition = await addRawSQLFilters(this.context, 'i', 'gym_id');
        query.andWhere(rolesFilterCondition);

        query.setParameters(params);
        return query;
    }

    async activeSesssionContracts(customerId: string) {
        let query = this.repository.createQueryBuilder('sc');
        query = await this.resolveParamsToFilters(query, {
            customerId,
            isPaid: true,
            status: SessionContractStatus.ACTIVE,
        });
    }

    async bookedCustomersByAdminAndGymId(adminId: string, brandId: string) {
        let instructor = await this.context.instructor.getByAdminIdAndGymId(adminId, brandId);
        let query = await this.repository.createQueryBuilder('sc')
            .andWhere('sc.instructor_id = :instructorId')
            .setParameters({instructorId: instructor.id})
            .select('sc.customerId')
            .getRawMany();
        return query;
    }

    sessionContractCapacityStatus(sessionContractId: string) {
        return this.context.sessionContract.sesssionContractPlainById(sessionContractId);
    }

    async sesssionContractPlain(customerId: string, instructorId: string, {active}: any) {
        const curDate = moment().format('YYYY-MM-DD');
        const pendingContracts: any = {};
        const totals: any = {total: 0, used: 0, remaining: 0};
        const possibleContractIds = [];
        const serviceIds: any = {};
        let dateStr = '';
        if (active === true) {
            dateStr = `sc.start_date <= '${curDate}' and sc.end_date  >= '${curDate}'`;
        }
        let contracts = camalCaseKeys(
            await this.connection.manager.query(
                `
        select main_tbl.*, sec_tbl.created_at from (
        select count(sc.id), sc.id, sc.total_sessions, opcs.status, sc.service_id from session_contracts sc
        inner join services s on s.id = sc.service_id
        inner join order_private_coach_sessions opcs on sc.id = opcs.session_contract_id
        where true
        and sc.is_paid = true
        ${dateStr}
        and sc.customer_id = '${customerId}'
        and sc.instructor_id = '${instructorId}'
        group by sc.id, sc.total_sessions, opcs.status
        order by sc.end_date asc
        ) main_tbl left join (
        select min(opcs2.created_at) as created_at, opcs2.session_contract_id from order_private_coach_sessions opcs2 
        where true 
        and opcs2.customer_id = '${customerId}'
        and opcs2.instructor_id = '${instructorId}'
        and opcs2.status not IN ('INIT')
        group by opcs2.session_contract_id
        ) sec_tbl on sec_tbl.session_contract_id = main_tbl.id;
      `
            )
        );

        const sortedContracts = sortBy(
            filter(contracts, (b: any) => b.status === 'ACTIVE'),
            (c: any) => c.createdAt
        );
        if (sortedContracts && Array.isArray(sortedContracts) && sortedContracts.length > 0) {
            totals.firstBookingDate = sortedContracts[0].createdAt;
        }

        contracts = groupBy(contracts, 'id');
        for (const key in contracts) {
            if (contracts.hasOwnProperty(key)) {
                const node = contracts[key];
                const init = find(node, (k: any) => k.status === 'INIT');
                const active = find(node, (k: any) => k.status === 'ACTIVE');
                const canceled = find(node, (k: any) => k.status === 'CANCELED');
                const total = init
                    ? Number(init.totalSessions)
                    : active
                        ? Number(active.totalSessions)
                        : canceled
                            ? canceled.totalSessions
                            : 0;
                totals.total += total;
                const used = active ? Number(active.count) : 0;
                totals.used += used;
                const remaining = total - used;
                for (let i = 0; i < remaining; i++) {
                    possibleContractIds.push(key);
                }
                totals.remaining += remaining;
                pendingContracts[key] = {total, used, remaining};
                serviceIds[key] = init ? init.serviceId : active ? active.serviceId : canceled.serviceId;
            }
        }

        return {contracts, pendingContracts, totals, possibleContractIds, serviceIds};
    }

    async sesssionContractPlainById(sessionContractId: string) {
        const totals: any = {total: 0, used: 0, remaining: 0};
        let contracts = camalCaseKeys(
            await this.connection.manager.query(
                `
        select main_tbl.*, sec_tbl.created_at from (
        select count(sc.id), sc.id, sc.total_sessions, opcs.status, sc.service_id from session_contracts sc
        inner join services s on s.id = sc.service_id
        inner join order_private_coach_sessions opcs on sc.id = opcs.session_contract_id
        where true
        and sc.is_paid = true
        and sc.id = '${sessionContractId}'
        group by sc.id, sc.total_sessions, opcs.status
        order by sc.end_date asc
        ) main_tbl left join (
        select min(opcs2.created_at) as created_at, opcs2.session_contract_id from order_private_coach_sessions opcs2 
        where true 
        and opcs2.session_contract_id = '${sessionContractId}'
        and opcs2.status not IN ('INIT')
        group by opcs2.session_contract_id
        ) sec_tbl on sec_tbl.session_contract_id = main_tbl.id;
      `
            )
        );

        const sortedContracts = sortBy(
            filter(contracts, (b: any) => b.status === 'ACTIVE'),
            (c: any) => c.createdAt
        );
        if (sortedContracts && Array.isArray(sortedContracts) && sortedContracts.length > 0) {
            totals.firstBookingDate = sortedContracts[0].createdAt;
        }

        contracts = groupBy(contracts, 'id');
        const node = contracts[sessionContractId];
        const init = find(node, (k: any) => k.status === 'INIT');
        const active = find(node, (k: any) => k.status === 'ACTIVE');
        const canceled = find(node, (k: any) => k.status === 'CANCELED');
        const total = init
            ? Number(init.totalSessions)
            : active
                ? Number(active.totalSessions)
                : canceled
                    ? canceled.totalSessions
                    : 0;
        totals.total += total;
        const used = active ? Number(active.count) : 0;
        totals.used += used;
        const remaining = total - used;
        totals.remaining += remaining;

        return totals;
    }

    async getAll(paging: any, params: any) {
        let query = this.repository.createQueryBuilder('sc');
        query.innerJoinAndSelect('sc.service', 's');
        query.leftJoinAndSelect('sc.sessions', 'sessions');
        query.leftJoinAndSelect('sc.instructor', 'i');
        query.innerJoinAndSelect('s.brand', 'b');
        query.innerJoinAndSelect('b.country', 'country');
        query.andWhere("sc.status != :_status ",{_status: SessionContractStatus.INACTIVE})
        //TODO: join with opcs to get the payment status of the session

        const filteredQuery = await addRawSQLFilterForBrands(this.context, 's', 'brand_id');
        query.andWhere(filteredQuery);
        const filteredQueryPT = await addQueryBuilderFiltersForInstructors(this.context, query, params, 'instructor_id');

        query = filteredQueryPT.query;
        params = filteredQueryPT.params;
        query = await this.resolveParamsToFilters(query, params);
        query.orderBy('sc.createdAt', 'DESC');
        let res: any = await this.paginator(query, paging);
        // Add discountedAmount to each session contract in the list
        res.list = await Promise.all(res.list.map(
            async (sessionContract: { sessions: any[]; discountedAmount: number; totalCost: number; }) => {
                let sessionContractDiscountedAmount = +sessionContract.totalCost
                const initSession = sessionContract?.sessions.find((session: any) => session.status === PrivateCoachSessionStatus.INIT)
                if (initSession) {
                    const {discountedAmount} = await this.context.orderPrivateCoach.repository.findOne({where: {id: initSession.orderPrivateCoachId}})

                    sessionContractDiscountedAmount = discountedAmount || sessionContractDiscountedAmount
                }
                sessionContract.discountedAmount = sessionContractDiscountedAmount

                const {sessions, ...restSessionContract} = sessionContract
                return restSessionContract
            }
        ))

        let salesByDetail: any = {}, customerDetails: any = {}
        if (params.type && res?.list?.length > 0) {
            let salesByIds: any = [];
            let customerIds: any = [];
            for (let i = 0; i < res?.list?.length; i++) {
                res?.list[i]?.customerId && customerIds.push(res?.list[i]?.customerId);
                res?.list[i]?.createdById && salesByIds.push(res?.list[i]?.createdById);
            }
            salesByDetail = await this.context.admin.repository.findBy({ id: In(salesByIds) });
            customerDetails = await this.context.customer.repository.findBy({ id: In(customerIds) });
        }
        const curDate = moment();
        res.list = map(res.list, (n: any) => {
            n.isExpired = false;
            if (n.status !== SessionContractStatus.CANCELED) {
                if (curDate.isBefore(n.startDate)) {
                    n.status = SessionContractStatus.NOT_STARTED;
                } else if (curDate.isBetween(n.startDate, n.endDate)) {
                    n.status = SessionContractStatus.STARTED;
                } else if (curDate.isAfter(n.endDate)) {
                    n.status = SessionContractStatus.ENDED;
                    n.isExpired = true;
                }
            }
            if (params.type) {
                n.salesBy = salesByDetail.find((s:{id:string}) => s.id === n?.createdById);
                n.customer = customerDetails.find((c:{id:string}) => c.id === n?.customerId);
            }
            return n;
        });
        res.list = await this.bindGroupMembers(res.list)
        res.list = await this.countBookedSessions(res.list)
        return res;
    }

    // async getOne(id: string) {
    //     let sessionContract: any = await this.repository.findOne({
    //         relations: ['instructor', 'service'],
    //         where: {id},
    //     });
    //     if (sessionContract) {
    //         let customerIds = [sessionContract.customerId]
    //         let adminIds = [sessionContract.createdById]
    //         if (!isEmpty(sessionContract.memberIds)) {
    //             customerIds = [...customerIds, ...sessionContract.memberIds]
    //         }
    //         const customers = await fetchUsersByIds(customerIds.join(','))
    //         const leads = await getLeadByGymAndCustomerIds([{
    //             gymId: sessionContract.service.gymId,
    //             userId: sessionContract.customerId
    //         }]);
    //         let adminResult: any = await fetchAdminsByIds(adminIds.join());
    //         const admins = adminResult.data
    //         sessionContract.salesBy = admins[sessionContract.createdById]
    //         sessionContract.customer = customers[sessionContract.customerId]
    //         sessionContract.lead = leads?.[sessionContract.service.gymId]?.[sessionContract.customerId]
    //         if (sessionContract.service.serviceType === ServiceType.GROUP_SESSION) {
    //             sessionContract.memberIds = map(sessionContract.memberIds, (customerId) => {
    //                 return {
    //                     id: customers[customerId].id,
    //                     firstName: customers[customerId].firstName,
    //                     lastName: customers[customerId].lastName,
    //                     fullName: customers[customerId].fullName,
    //                     email: customers[customerId].email,
    //                     contactNumber: customers[customerId].contactNumber,
    //                     photo: customers[customerId].photo,
    //                 }
    //             })
    //         }
    //         sessionContract = (await this.countBookedSessions([sessionContract]))[0]
    //     }
    //     return sessionContract
    // }

    async cancelSessionContract(id: string, input: any) {
        try {
            let refund = 0
            let discountedAmount = 0
            const {refundAmount, note} = input
            let sessionContract = await this.repository.findOne({
                relations: ['service', 'sessions'],
                where: {id}
            })
            if (!sessionContract) {
                return {
                    success: false,
                    errors: [SessionContractError.INVALID_ID],
                    error: SessionContractError.INVALID_ID,
                    errorMessage: 'Invalid ID'
                }
            }

            sessionContract = (await this.countBookedSessions([sessionContract]))[0]

            const {status, isPaid, bookedSessions, totalCost, totalSessions, remainingSessions, customerId, instructorId, conductedSessions} = sessionContract
            if (
                status === SessionContractStatus.CANCELED
                || status === SessionContractStatus.ENDED
                || status === SessionContractStatus.TERMINATED
            ) {
                return {
                    success: false,
                    errors: [SessionContractError.NOT_ALLOWED],
                    error: SessionContractError.NOT_ALLOWED,
                    errorMessage: 'You are not allowed to take this action'
                }
            }

            if (isPaid) {
                if (bookedSessions && bookedSessions - conductedSessions > 0) {
                    return {
                        success: false,
                        errors: [SessionContractError.DELETE_SESSIONS],
                        error: SessionContractError.DELETE_SESSIONS,
                        errorMessage: 'There are booked sessions, please cancel them first.'
                    }
                }

                refund = refundAmount <= +totalCost ? refundAmount : (+totalCost / totalSessions) * remainingSessions
            }

            await this.repository.createQueryBuilder('sessionContract')
                .update()
                .set({status: SessionContractStatus.CANCELED, note})
                .where('id = :id', {id})
                .execute();

            const initSession = sessionContract.sessions?.find((session: any) => session.status === PrivateCoachSessionStatus.INIT)
            if (initSession) {
                const orderPrivateCoach = await this.context.orderPrivateCoach.repository.findOne({where: {id: initSession.orderPrivateCoachId}})
                discountedAmount = orderPrivateCoach.discountedAmount || discountedAmount

                if (discountedAmount) refund = refundAmount <= +discountedAmount ? refundAmount : (+discountedAmount / totalSessions) * remainingSessions

                await this.context.orderPrivateCoach.repository.createQueryBuilder('orderPrivateCoach')
                    .update()
                    .set({refund})
                    .where('id = :id', {id: orderPrivateCoach.id})
                    .execute();
            }
            return {success: true}
        } catch (error: any) {
            return {
                success: false,
                errors: [SessionContractError.INTERNAL_SERVER_ERROR],
                error: SessionContractError.INTERNAL_SERVER_ERROR,
                errorMessage: error.message
            }
        }
    }

    async countBookedSessions(sessionContracts: any[]) {
        if (sessionContracts.length) {
            const sessionContractIds = sessionContracts.map((e: any) => e.id)
            const bookingCount = camalCaseKeys(await this.context.orderPrivateCoachSession.repository.createQueryBuilder()
                .select('session_contract_id').addSelect('COUNT(session_contract_id)')
                .where(`status = :status`, {status: PrivateCoachSessionStatus.ACTIVE})
                .andWhere(`session_contract_id IN (:...ids)`, {ids: sessionContractIds})
                .groupBy('session_contract_id')
                .getRawMany())
            const conductedCount = camalCaseKeys(await this.context.orderPrivateCoachSession.repository.createQueryBuilder('opcs')
                .select('session_contract_id').addSelect('COUNT(session_contract_id)')
                .innerJoin('opcs.attendedSession', 'a')
                .where(`a.status = :status`, {status: PTSessionAttendStatus.ATTENDED})
                .andWhere(`opcs.session_contract_id IN (:...ids)`, {ids: sessionContractIds})
                .groupBy('session_contract_id')
                .getRawMany())
            for (const [i, sessionContract] of sessionContracts.entries()) {
                const sc = bookingCount.find((e: { sessionContractId: string }) => e.sessionContractId === sessionContract.id)
                const cc = conductedCount.find((e: { sessionContractId: string }) => e.sessionContractId === sessionContract.id)
                const bookedSessions = sc?.count ? parseInt(sc.count) : 0
                const conductedSessions = cc?.count ? parseInt(cc.count) : 0
                sessionContracts[i].bookedSessions = bookedSessions
                sessionContracts[i].conductedSessions = conductedSessions
                sessionContracts[i].remainingSessions = sessionContracts[i].totalSessions - bookedSessions;
            }
        }
        return sessionContracts
    }

    async bindGroupMembers(sessionContracts:any[]) {
        let customerIds: any = []
        for (const sessionContract of sessionContracts) {
            if (sessionContract.memberIds?.length) {
                customerIds = [...customerIds, ...sessionContract.memberIds]
            }
        }
        if (customerIds.length) {

            const customers = await this.context.customer.repository.findBy({id: In(customerIds)})
            for (const [index, sessionContract] of sessionContracts.entries()) {
                let members: any = null
                if (sessionContract.memberIds?.length) {
                    members = []
                    for (const customerId of sessionContract!.memberIds) {
                        const customer = customers.find((c:{id:string}) => c.id === customerId)
                        members.push(customer)
                    }
                }
                sessionContracts[index].members = members
            }
        }
        return sessionContracts
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = ''
        const data:any = {
            existingEntity: await this.getById(input.id),
        }

        if (input.id && !data.existingEntity) {
            errors.push(SessionContractError.INVALID_ID);
        }

        const service = await this.context.service.show(input.serviceId)
        if(isEmpty(service.data)){
            errors.push(SessionContractError.INVALID_SERVICE_ID);
        }else {
            data.service = service.data
        }

        const customer = await this.context.customer.show(input.customerId)
        if(isEmpty(customer.data)){
            errors.push(SessionContractError.CUSTOMER_NOT_FOUND);
        }else {
            data.customer = customer.data
        }

        if (data.service.serviceType === ServiceType.GROUP_SESSION) {
            if (!isEmpty(input.memberIds)) {
                const customerIds: string[] = uniq(input.memberIds)
                const customers = await this.context.customer.repository.findBy({ id: In(customerIds) })
                if (isEmpty(customers) || Object.keys(customers).length !== customerIds.length) {
                    errors.push(SessionContractError.CUSTOMER_NOT_FOUND);
                } else if (Object.keys(customers).length > data.service.groupNumber) {
                    errors.push(SessionContractError.GROUP_MEMBERS_LIMIT_EXCEEDED);
                    errorMessage = 'Maximum of '+data.service.groupNumber+' members are allowed.'
                } else if (input.memberIds.includes(input.customerId)) {
                    errors.push(SessionContractError.INVALID_GROUP_NUMBER);
                    errorMessage = 'Group member should not include contract author.'
                }
            }
        }

        if (input.instructorId) {
            const instructor = await this.context.instructor.getById(input.instructorId);
            if(!instructor){
                errors.push(SessionContractError.INSTRUCTOR_NOT_FOUND);
            }
        }

        return {errors, data, errorMessage};
    }

    async save(input: any, recordTimeline = true) {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            const {existingEntity, service} = data;
            const model:SessionContractEntity = existingEntity || new SessionContractEntity()
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                model.customerId = input.customerId;
                model.gymId = data.customer.gymId;
                model.instructorId = input.instructorId;
                model.startDate = input.startDate
                model.endDate = moment(model.startDate).add(service.sessionDuration,'days').toDate();
                model.serviceId = input.serviceId;
                model.totalCost = Number(service.totalCost);
                model.sessionDuration = Number(service.sessionDuration);
                model.totalSessions = Number(service.totalSessions);
                model.groupNumber = Number(service.groupNumber || 0)
                model.source = input.source;
                model.note = input.note;
                model.createdById = model.createdById || this.context.adminId
                model.lastUpdatedById = input.id ? this.context.adminId : null
                model.userServicePack = input?.userServicePack;
                model.batchNo = input?.batchNo || null;
                model.externalId = input?.externalId || null;
                model.memberIds = (data.service.serviceType === ServiceType.GROUP_SESSION && !isEmpty(input.memberIds)) ? input.memberIds : null
                if (input.hasOwnProperty('isPaid') && !model.isPaid) {
                    model.isPaid = input?.isPaid || false;
                }
                await transactionalEntityManager.save(model);
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction);
                return {errors: [SessionContractError.TRANSACTION_EXCEPTION]};
            }

            /**
             * Record Lead Timeline
             * */
            // if(recordTimeline){
            //     const leadTimeline: SaveLeadTimeline = {
            //         type: existingEntity ? LeadTimelineType.UPDATE_SESSION_CONTRACT : LeadTimelineType.ADD_SESSION_CONTRACT,
            //         leadId: customer.leadId,
            //         gymId: customer.gymId,
            //         createdBy: createdById,
            //         serviceContractDetails: JSON.stringify(model)
            //     }
            //     await this.context.leadTimeline.repository.save(leadTimeline)
            // }

            return this.successResponse(model);
        } catch (error) {
            console.log(error);
            return {errors: [SessionContractError.EXCEPTION]};
        }
    }

    /**
     * get the counts for sessionContracts today/month
     * @returns today/month count
     */
    async sessionContractCount(type: string) {
        let countResult: any = [];
        let params: any = {};
        // let countQuery = this.repository.createQueryBuilder('sc').innerJoinAndSelect('sc.instructor', 'i');
        // countQuery.select('COUNT(*)', 'count');

        // const filteredQuery = await addQueryBuilderFilters(this.context, countQuery, params, 'gym_id');
        // countQuery = filteredQuery.query;
        // params = filteredQuery.params;
        // countQuery = this.addTypeCheck(countQuery, type, params);
        // countResult = await countQuery.getRawOne();
        // if (countResult) {
        //   return { count: countResult.count };
        // }
        // return { count: 0 };

        let query = this.repository.createQueryBuilder('sc');
        query.innerJoinAndSelect('sc.service', 's');
        //query.leftJoinAndSelect('sc.instructor', 'i');
        query.innerJoinAndSelect('s.brand', 'brand');

        const filteredQuery = await addRawSQLFilterForBrands(this.context, 's', 'brand_id');
        query.andWhere(filteredQuery);
        const filteredQueryPT = await addQueryBuilderFiltersForInstructors(this.context, query, params, 'instructor_id');
        query = filteredQueryPT.query;
        params = filteredQueryPT.params;
        query = this.addTypeCheck(query, type, params);
        query.andWhere(`sc.user_service_pack is null`);
        query.andWhere(`sc.status = '${SessionContractStatus.ACTIVE}'`)
        query.select('COUNT(*)', 'count');
        countResult = await query.getRawOne();
        if (countResult) {
            return {count: countResult.count};
        }
        return {count: 0};
    }

    async sessionContractList(type: string) {
        let listResult: any = [];
        let params: any = {};
        let listQuery = this.repository
            .createQueryBuilder('sc')
            .innerJoinAndSelect('sc.service', 's')
            .innerJoinAndSelect('sc.instructor', 'i');
        listQuery = this.addTypeCheck(listQuery, type, params);
        listResult = await listQuery.getMany();
        if (listResult) {
            return {list: listResult};
        }
        return {list: []};
    }

    addTypeCheck(query: any, type: string, params: any) {
        let sd: string, ed: string;
        if (type === 'TODAY') {
            sd = moment().startOf('day').format('YYYY-MM-DD HH:mm:ss');
            ed = moment().endOf('day').format('YYYY-MM-DD HH:mm:ss');
        } else {
            sd = moment().startOf('month').format('YYYY-MM-DD HH:mm:ss');
            ed = moment().endOf('month').format('YYYY-MM-DD HH:mm:ss');
        }
        query.andWhere('sc.created_at >= :sd');
        query.andWhere('sc.created_at <= :ed');
        // query.andWhere('sc.is_paid = true');
        query.setParameters({sd, ed, ...params});
        return query;
    }

    async allSessionContracts(params: any) {
        let query = await this.repository.createQueryBuilder('sc')
            .innerJoinAndSelect('sc.service', 's')
            .leftJoinAndSelect('sc.instructor', 'i')
            .innerJoinAndSelect('s.brand', 'brand')
        const filteredQuery = await addRawSQLFilters(this.context, 's', 'gym_id');
        query.andWhere(filteredQuery);
        const filteredQueryPT = await addQueryBuilderFiltersForInstructors(this.context, query, params, 'instructor_id');
        query = filteredQueryPT.query;
        params = filteredQueryPT.params;
        query = await this.resolveParamsToFilters(query, params);
        const sessionContracts = await query.getMany()
        return {sessionContracts}
    }

    async getOne(id:string){
        try {
            let sessionContract:any = await this.repository.findOne({
                relations: ['instructor','service','service.brand','customer','customer.gym','createdBy','lastUpdatedBy'],
                where: {id},
            });
            if(sessionContract){
                if (!(await accessRulesByRoleHierarchy(this.context, {gymId: sessionContract.customer.gymId}))) {
                    return this.formatErrors([ServiceError.NOT_ALLOWED],'Permission denied')
                }
                if(sessionContract.service.serviceType === ServiceType.GROUP_SESSION && sessionContract.memberIds?.length){
                    const customers = await this.context.customer.repository.findBy({id: In(sessionContract.memberIds)})
                    sessionContract.members = map(sessionContract.memberIds, (customerId:string) => {
                        let customer = customers.find((c:{id:string}) => c.id === customerId)
                        return {
                            id: customer.id,
                            firstName: customer.firstName,
                            lastName: customer.lastName,
                            fullName: customer.fullName,
                            customerCode: customer.customerCode,
                            email: customer.email,
                            contactNumber: customer.contactNumber,
                            photo: customer.photo,
                        }
                    })
                }
                //sessionContract = (await this.countBookedSessions([sessionContract]))[0]
            }
            return this.successResponse(sessionContract)
        }catch (e) {
            console.log(e)
        }

    }

    /**
     * Dashboard Stats
     * */
    async getGymActiveContractsCount(input:DashboardStatsInput): Promise<number>{
        const { start, end, gymId } = input
        return this.repository
            .createQueryBuilder('sc')
            .where('sc.gymId = :gymId', { gymId })
            .andWhere('sc.startDate <= :end', { start })
            .andWhere('sc.endDate >= :start', { end })
            .andWhere('sc.status = :status', { status: SessionContractStatus.ACTIVE })
            .andWhere('sc.isPaid = :isPaid', { isPaid: true })
            .getCount();
    }

    /**
     * A Cron method.
     * */
    async expireContracts(){
        const query = `UPDATE session_contracts SET status = '${SessionContractStatus.ENDED}' WHERE end_date <= NOW() AND status = '${SessionContractStatus.ACTIVE}'`
        return this.connection.manager.query(query)
    }
}
