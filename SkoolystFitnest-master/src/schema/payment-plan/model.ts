import BaseModel from '../baseModel';
import { PaymentPlan as PaymentPlanEntity } from '../../database/entity/PaymentPlan';
import Context from '../context';
import {accessRulesByRoleHierarchy, addQueryBuilderFilterWithAuth} from "../../shared/directives/DataRoleUtils";
import { GlobalError } from "../root/enum";
import { isEmpty } from "lodash";
import { validate } from "class-validator";
import { Status } from "../../database/entity/root/enums";
import {ServicePack} from "../../database/entity/ServicePack";

export default class PaymentPlan extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(PaymentPlanEntity), context);
    }

    async getAll(paging: { limit: number; page: number }, params: any) {
        let query = this.repository.createQueryBuilder('pp')
            .leftJoinAndSelect('pp.membershipPlan', 'mp')
            .leftJoinAndSelect('pp.servicePacks', 'sp')
            .leftJoinAndSelect('sp.service', 's')
            .leftJoinAndSelect('mp.group', 'mpg')
            .leftJoinAndSelect('mpg.brand', 'b')
            .leftJoinAndSelect('b.country', 'c')
            .leftJoinAndSelect('pp.createdBy', 'cb')
            .leftJoinAndSelect('pp.lastUpdatedBy', 'ub')
            .andWhere('mpg.brand_id = :brandId')
        query = await addQueryBuilderFilterWithAuth(this.context, query, 'mpg.brand_id');
        if(params.searchText){
            params.searchText = `%${params.searchText}%`
            query.andWhere('pp.name ILIKE :searchText')
        }
        if(params.membershipPlanId){
            query.andWhere('pp.membership_plan_id = :membershipPlanId')
        }
        if(params.status){
            query.andWhere('pp.status = :status')
        }
        query.setParameters(params);
        return this.paginator(query, paging)
    }

    /**
     * Retrieve record based on admin role.
     * */
    async show(id:string) {
        const paymentPlan:PaymentPlanEntity = await this.repository.findOne({
            relations: ['membershipPlan','membershipPlan.group','membershipPlan.group.brand','membershipPlan.group.brand.country','servicePacks','servicePacks.service','createdBy','lastUpdatedBy'],
            where: {id}
        })
        if(!paymentPlan){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Payment plan not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: paymentPlan.membershipPlan.group.brandId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied')
        }
        return this.successResponse(paymentPlan)
    }

    async save(input:any) {
        let resErrors: any[] = []
        try {
            const {errors, errorMessage, data} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const paymentPlan = data.existingEntity || new PaymentPlanEntity()
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                paymentPlan.name = input.name
                paymentPlan.type = input.type
                paymentPlan.price = input.price
                paymentPlan.membershipPlanId = input.membershipPlanId
                paymentPlan.installmentAmount = input.installmentAmount
                paymentPlan.installmentRounds = input.installmentRounds
                paymentPlan.installmentFrequencyType = input.installmentFrequencyType
                paymentPlan.surcharge = input.surcharge
                paymentPlan.joiningFee = input.joiningFee
                paymentPlan.paymentRecursionDuration = input.paymentRecursionDuration
                paymentPlan.paymentRecursionType = input.paymentRecursionType
                paymentPlan.hasEndDate = input.hasEndDate
                paymentPlan.recursionDuration = input.recursionDuration
                paymentPlan.recursionPeriod = input.recursionPeriod
                paymentPlan.chargeOnFirst = input.chargeOnFirst
                paymentPlan.giftPeriodFree = input.giftPeriodFree
                paymentPlan.gracePeriodDays = input.gracePeriodDays
                paymentPlan.allowFreeze = input.allowFreeze
                paymentPlan.freezesList = input.freezesList
                paymentPlan.allDays = input.allDays
                paymentPlan.days = input.days
                paymentPlan.unlimited = input.unlimited
                paymentPlan.numberOfCheckIns = input.numberOfCheckIns
                paymentPlan.interval = input.interval
                paymentPlan.bringGymBuddy = input.bringGymBuddy
                paymentPlan.numberOfTimes = input.numberOfTimes
                paymentPlan.gymBuddyInterval = input.gymBuddyInterval
                paymentPlan.freeOfCharge = input.freeOfCharge
                paymentPlan.gymBuddyPrice = input.gymBuddyPrice
                paymentPlan.customBilling = input.customBilling
                paymentPlan.createdById = paymentPlan.createdById || this.context.adminId

                const validationErrors = await validate(paymentPlan);
                if (validationErrors && validationErrors[0]?.constraints) {
                    return {
                        errors: [GlobalError.INVALID_FIELD_FORMAT, ...resErrors],
                        errorMessage:"Please check the fields format : " +
                            validationErrors[0].constraints[Object.keys(validationErrors[0].constraints)[0]],
                        error: GlobalError.INVALID_FIELD_FORMAT,
                    };
                }
                await transactionalEntityManager.save(paymentPlan);

                /**
                 * Manage service packs
                 * */
                let promises = []
                if(paymentPlan.id){
                    promises.push(this.context.servicePack.repository.delete({ paymentPlanId: paymentPlan.id }))
                }
                if(input.servicePacks?.length && (input.servicePacks.filter((e:ServicePack) => !isEmpty(e?.serviceId)).length || input.servicePacks.filter((e:ServicePack) => !isEmpty(e?.classId)).length) ){
                    for (const sp of input.servicePacks) {
                        const servicePack = new ServicePack()
                        servicePack.paymentPlanId = paymentPlan.id
                        servicePack.serviceId = sp.serviceId
                        servicePack.serviceQty = sp.serviceQty
                        servicePack.classQty = sp.classQty
                        servicePack.classId = sp.classId
                        promises.push(transactionalEntityManager.save(servicePack))
                    }
                }
                await Promise.all(promises)
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                return {errors: [GlobalError.INTERNAL_SERVER_ERROR], errorMessage: errors[0]};
            }
            return this.successResponse(paymentPlan);
        } catch (error: any) {
            console.log(error);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], errorMessage: error.message};
        }
    }

    async saveValidate(input: any) {
        let errors:any = [], errorMessage = null, data:any
        data = {
            existingEntity: await this.getById(input.id),
            membershipPlan: await this.context.membershipPlan.repository.findOne({
                relations: ['group'],
                where: { id: input.membershipPlanId }
            }),
        }
        if(input.id && !data.existingEntity){
            errors.push(GlobalError.RECORD_NOT_FOUND);
            errorMessage = 'Record not found';
            return { errors, data, errorMessage };
        }
        if(!data.membershipPlan){
            errors.push(GlobalError.EXCEPTION);
            errorMessage = 'Membership plan not found';
            return { errors, data, errorMessage };
        }

        if (!(await accessRulesByRoleHierarchy(this.context, { brandId: data.membershipPlan.group.brandId }))) {
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'Permission denied';
        }
        return { errors, data, errorMessage };
    }

    async delete(id:any) {
        let errors:any = [], errorMessage = null, status = false
        const row = await this.getById(id)
        if(!row){
            errors.push(GlobalError.RECORD_NOT_FOUND);
            errorMessage = 'Record not found';
            return { errors, errorMessage, status };
        }else if(row.status === Status.INACTIVE){
            errors.push(GlobalError.ALREADY_DELETED);
            errorMessage = 'Record already deleted';
            return { errors, errorMessage, status };
        }
        if (!(await accessRulesByRoleHierarchy(this.context, { brandId: row.brandId }))) {
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'You are not allowed to perform this operation.';
            return { errors, errorMessage, status };
        }
        const membershipPlan = await this.context.membershipPlan.repository.findOneBy({ paymentPlanId: id })
        if(membershipPlan){
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'Record is associated with membership plans.';
            return { errors, errorMessage, status };
        }
        row.status = Status.INACTIVE
        await row.save()
        return { errors, errorMessage, status: true };
    }

}