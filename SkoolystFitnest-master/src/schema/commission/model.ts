import BaseModel from "../baseModel";
import {Commission as CommissionEntity} from "../../database/entity/Commission";
import {createLoaders} from "../admin/loaders";
import {PTCommissionFilter, PTCommissionInput, GetPTCommissionAmount, PTCommissionValidate, PTCommissionRefund} from "./interface";
import {GlobalError, OrderType} from "../root/enum";
import {isEmpty,first} from "lodash";
import {Between} from "typeorm";
import {CommissionType} from "../instructor-commission/enum";
import {PagingInterface} from "../../interfaces";
import {addQueryBuilderFilters, addQueryBuilderFiltersForInstructors} from "../../shared/directives/DataRoleUtils";
import moment from "moment";
import {DashboardStatsInput} from "../admin/interfaces";
import Money from "../../shared/lib/currency";

export default class Commission extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(CommissionEntity), context);
        this.loaders = createLoaders(this);
    }

    async ptCommission(paging:PagingInterface, _params:PTCommissionFilter) {
        const {startDate, endDate, instructorId, settlement} = _params
        let params:any = _params
        let query = this.repository.createQueryBuilder('comm')
            .innerJoinAndSelect('comm.instructor','i')
            .innerJoinAndSelect('comm.payment','p')
            .innerJoinAndSelect('comm.customer','c')
            .innerJoinAndSelect('comm.service','s')

        const filteredQuery = await addQueryBuilderFilters(this.context, query, params, 'gym_id');
        query = filteredQuery.query;
        params = filteredQuery.params;

        const filteredQueryPT = await addQueryBuilderFiltersForInstructors(this.context, query, params, 'instructor_id');
        query = filteredQueryPT.query;
        params = filteredQueryPT.params;

        params.orderType = OrderType.PRIVATE_COACH
        query.andWhere('comm.orderType = :orderType')
            .andWhere('comm.gymId = :gymId')
        if(instructorId){
            query.andWhere('comm.instructorId = :instructorId',{instructorId});
        }
        if(startDate){
            params.startDate = moment(startDate).toDate()
            query.andWhere('comm.createdAt >= :startDate');
        }
        if(endDate){
            params.endDate = moment(endDate).toDate()
            query.andWhere('comm.createdAt <= :endDate');
        }
        if(settlement !== undefined){
            query.andWhere('comm.settlement = :settlement');
        }
        query.setParameters(params)
        query.orderBy('comm.createdAt','DESC')
        return this.paginator(query, paging);
    }

    async validatePTCommission(input:PTCommissionValidate) {
        const {serviceId, instructorId} = input
        if(!serviceId){
            return this.formatErrors([GlobalError.VALIDATION_ERROR], 'Service is required')
        }
        const service = await this.context.service.repository.findOneBy({id:serviceId})
        if(!service){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND], 'Service not found')
        }

        const instructorCommission = await this.context.instructorCommission.repository.findOneBy({serviceId, instructorId, orderType:OrderType.PRIVATE_COACH})
        if(!instructorCommission){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND], 'Instructor commission not found')
        }

        const commissionAmount = instructorCommission.type === CommissionType.FIXED ? instructorCommission.amount : (Number(instructorCommission.percentage)/100)*Number(service.totalCost)
        if(commissionAmount > service.totalCost){
            return this.formatErrors([GlobalError.VALIDATION_ERROR], 'Instructor commission is exceeding service cost.')
        }
        if(commissionAmount === 0) {
            return this.formatErrors([GlobalError.VALIDATION_ERROR], 'Invalid session-contract commission settings')
        }
        return { errors: [], errorMessage: '', data: {commissionAmount,instructorCommission}, status: true }
    }

    async getContractCommissionAmount(input:GetPTCommissionAmount) {
        const { serviceId, instructorId } = input
        const service = await this.context.service.repository.findOneBy({ id: serviceId });
        const instructorCommission = await this.context.instructorCommission.repository.findOneBy({
            serviceId,
            instructorId,
            orderType: OrderType.PRIVATE_COACH,
        })
        if(!instructorCommission) return 0
        return instructorCommission.type === CommissionType.FIXED ? instructorCommission.amount : (Number(instructorCommission.percentage) / 100) * Number(service.totalCost);
    }

    async saveContractCommission(input:PTCommissionInput) {
        try {
            const {data, errors, errorMessage }:any = await this.validatePTCommission(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors,errorMessage)
            }

            const { serviceId, instructorId, customerId, paymentId, sessionContractId } = input
            const orderType = OrderType.PRIVATE_COACH
            const {commissionAmount, instructorCommission} = data

            const commission = new CommissionEntity()
            commission.type = instructorCommission.type
            commission.orderType = orderType
            commission.instructorId = instructorId
            commission.serviceId = serviceId
            commission.sessionContractId = sessionContractId
            commission.customerId = customerId
            commission.paymentId = paymentId
            commission.gymId = instructorCommission.gymId
            commission.percentage = instructorCommission.percentage
            commission.amount = commissionAmount
            commission.currencyCode = instructorCommission.currencyCode
            commission.currencySymbol = instructorCommission.currencySymbol
            await commission.save()

            return this.successResponse(commission)
        } catch (e:any) {
            console.log(e)
            return this.errorResponse(e.message)
        }
    }

    async totalPTCommission(input:DashboardStatsInput): Promise<number|string>{
        const { start, end, gymId } = input
        const commissions:CommissionEntity[] = await this.repository.findBy({
            gymId,
            orderType: OrderType.PRIVATE_COACH,
            createdAt: Between(start,end)
        })
        let amount:any = commissions.reduce((sum, commission) => sum + Number(commission.amount), 0)
        if(commissions.length){
            amount = Money.displayAmount(first(commissions)!.currencySymbol,Math.round(amount));
        }
        return amount
    }

    async refundCommission(input:PTCommissionRefund) {
        const { sessionContractId, gymProfitPercentage } = input
        const commission = await this.repository.findOneBy({sessionContractId})
        if (!commission) return;

        commission.settlement = true
        commission.amount = (gymProfitPercentage / 100) * commission.amount;
        return commission.save()
    }

}