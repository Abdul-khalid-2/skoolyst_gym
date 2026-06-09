import BaseModel from '../baseModel';
import {MembershipPlan as MembershipPlanEntity} from '../../database/entity/MembershipPlan';
import Context from '../context';
import {isEmpty} from "lodash";
import {accessRulesByRoleHierarchy, addQueryBuilderFilterWithAuth} from "../../shared/directives/DataRoleUtils";
import {GlobalError} from "../root/enum";
import {validate} from "class-validator";
import {Gym} from "../../database/entity/Gym";
import {ChampionType} from "./enum";

export default class MembershipPlan extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(MembershipPlanEntity), context);
    }

    async getAll(paging: { limit: number; page: number }, params: any) {
        let query = this.repository.createQueryBuilder('mp')
            .leftJoinAndSelect('mp.group', 'group')
            .leftJoinAndSelect('mp.paymentPlans', 'pp')
            .leftJoinAndSelect('mp.createdBy', 'cb')
            .leftJoinAndSelect('mp.lastUpdatedBy', 'ub')
            .leftJoinAndMapMany(
                'mp.customGyms',
                Gym,
                'gym',
                'gym.id = ANY (string_to_array(mp.custom_gym_ids, \',\')::uuid[])'
            ).where('group.brand_id = :brandId')
        query = await addQueryBuilderFilterWithAuth(this.context, query, 'group.brand_id');
        if(params.searchText){
            params.searchText = `%${params.searchText}%`;
            query.andWhere('(mp.name ILIKE :searchText)');
        }
        if(params.status){
            query.andWhere('(mp.status = :status)');
        }

        query.orderBy('pp.price','ASC')
        query.setParameters(params);
        return this.paginator(query, paging)
    }

    /**
     * Retrieve a record based on admin role.
     * */
    async show(id:string) {
        const membershipPlan:MembershipPlanEntity = await this.repository.createQueryBuilder('mp')
            .leftJoinAndSelect('mp.group', 'g')
            .leftJoinAndSelect('g.brand', 'b')
            .leftJoinAndSelect('mp.createdBy', 'cb')
            .leftJoinAndSelect('mp.lastUpdatedBy', 'ub')
            .leftJoinAndMapMany(
                'mp.customGyms',
                Gym,
                'gym',
                'gym.id = ANY (string_to_array(mp.custom_gym_ids, \',\')::uuid[])'
            ).where('mp.id = :id',{id})
            .getOne()

        if(!membershipPlan){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Record not found.')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: membershipPlan.group.brandId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied')
        }
        return this.successResponse(membershipPlan)
    }

    async save(input:any) {
        let resErrors: any[] = []
        try {
            const { errors, errorMessage, data } = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return { error: errors[0], errorMessage, errors };
            }
            const membershipPlan:MembershipPlanEntity = data.existingEntity || new MembershipPlanEntity()
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                membershipPlan.name = input.name
                membershipPlan.groupId = input.groupId
                membershipPlan.description = input.description
                membershipPlan.trial = input.trial
                membershipPlan.visible = input.visible
                membershipPlan.gender = input.gender
                membershipPlan.minAge = input.minAge
                membershipPlan.maxAge = input.maxAge
                membershipPlan.gracePeriodCancellation = input.gracePeriodCancellation
                membershipPlan.gracePeriodChange = input.gracePeriodChange
                membershipPlan.gracePeriodTransfer = input.gracePeriodTransfer
                membershipPlan.gracePeriodRelocation = input.gracePeriodRelocation
                membershipPlan.gracePeriodEarlyRenewal = input.gracePeriodEarlyRenewal
                membershipPlan.isChampion = input.isChampion
                membershipPlan.championType = input.championType
                membershipPlan.champAppId = data.group.brand.appId
                membershipPlan.customGymIds = input.customGymIds
                membershipPlan.createdById = membershipPlan.createdById || this.context.adminId
                membershipPlan.lastUpdatedById = input.id ? this.context.adminId : null
                const validationErrors = await validate(membershipPlan);
                if (validationErrors && validationErrors[0]?.constraints) {
                    return {
                        errors: [GlobalError.INVALID_FIELD_FORMAT, ...resErrors],
                        errorMessage:validationErrors[0].constraints[Object.keys(validationErrors[0].constraints)[0]],
                        error: GlobalError.INVALID_FIELD_FORMAT,
                    };
                }
                await transactionalEntityManager.save(membershipPlan);
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                return {errors: transaction.errors, errorMessage: transaction.errorMessage};
            }

            return this.successResponse(membershipPlan);
        } catch (error: any) {
            console.log(error);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], errorMessage: error.message};
        }
    }

    async saveValidate(input: any) {
        let errors:any = [], errorMessage = null, data:any
        data = {
            existingEntity: await this.getById(input.id),
            group: await this.context.membershipPlanGroup.repository.findOne({
                relations: ['brand'],
                where: { id: input.groupId }
            }),
        }
        if(input.id && !data.existingEntity){
            errors.push(GlobalError.RECORD_NOT_FOUND);
            errorMessage = 'Record not found';
            return { errors, data, errorMessage };
        }

        if (!(await accessRulesByRoleHierarchy(this.context, { brandId: data.group.brand.id }))) {
            errors.push(GlobalError.NOT_ALLOWED);
            errorMessage = 'You are not allowed to perform this operation.';
        }

        if(isEmpty(errors) && input.isChampion && !input.championType){
            errors.push(GlobalError.VALIDATION_ERROR);
            errorMessage = 'Please provide scope.';
        }

        if(isEmpty(errors) && input.isChampion && input.championType === ChampionType.CUSTOM && isEmpty(input.customGymIds)){
            errors.push(GlobalError.VALIDATION_ERROR);
            errorMessage = 'Please provide coverage.';
        }
        return { errors, data, errorMessage };
    }
}