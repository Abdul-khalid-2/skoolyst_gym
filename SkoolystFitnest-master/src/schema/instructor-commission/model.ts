import BaseModel from '../baseModel';
import {InstructorCommission as InstructorCommissionEntity} from '../../database/entity/InstructorCommission';
import Context from '../context';
import {InstructorCommissionFilter, SaveInstructorCommission} from "./interface";
import {GlobalError, OrderType} from "../root/enum";
import {accessRulesByRoleHierarchy, addQueryBuilderFilters} from "../../shared/directives/DataRoleUtils";
import {isEmpty} from "lodash";
import {CommissionType} from "./enum";

export default class InstructorCommission extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(InstructorCommissionEntity), context);
    }

    async getAll(params:InstructorCommissionFilter){
        if(!params.gymId && !params.instructorId){
            return { list: [], errors: [GlobalError.VALIDATION_ERROR], errorMessage: 'Provide either gym or instructor ID' }
        }
        let gymId = params.gymId
        if(params.instructorId){
            const instructor = await this.context.instructor.getById(params.instructorId)
            gymId = instructor.gymId
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId}))) {
            return { list: [] }
        }

        let query = this.repository.createQueryBuilder('ic')
        if(params.orderType === OrderType.PRIVATE_COACH){
            query.innerJoinAndSelect('ic.service','s')
        }else if(params.orderType === OrderType.GYM_CLASS){
            query.innerJoinAndSelect('ic.gymClass','gc')
        }

        if(params.gymId){
            query.andWhere('ic.gymId = :gymId')
        }
        if(params.instructorId){
            query.andWhere('ic.instructorId = :instructorId')
        }

        query.andWhere('ic.orderType = :orderType').setParameters(params)
        return { list: await query.getMany() };
    }

    async saveValidate(input:SaveInstructorCommission){
        const {rates, orderType, instructorId} = input
        const errors: string[] = [];
        let errorMessage = '';
        const data = {
            instructor: await this.context.instructor.repository.findOne({
                relations:['gym','gym.brand','gym.brand.country'],
                where: {id: instructorId}
            })
        }

        if (!data.instructor) {
            return this.formatErrors([GlobalError.VALIDATION_ERROR],'Instructor not found')
        }

        if (!(await accessRulesByRoleHierarchy(this.context, {gymId:data.instructor.gymId}))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED],'Permission denied!')
        }
        if(!isEmpty(rates)){
            if(orderType === OrderType.PRIVATE_COACH){
                const services = rates.map((e:any) => e.serviceId).filter((e) => !isEmpty(e) )
                if(!services.length || services.length !== rates.length){
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'One or more services are empty.')
                }
                const set = new Set(services)
                if(services.length !== set.size ) {
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'Duplication found.')
                }
            } else if(orderType === OrderType.GYM_CLASS){
                const classes = rates.map((e:any) => e.classId).filter((e) => !isEmpty(e) )
                if(!classes.length || classes.length !== rates.length){
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'One or more classes are empty.')
                }
                const set = new Set(classes)
                if(classes.length !== set.size ) {
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'Duplication found.')
                }
            }

            for (const rate of rates) {
                if(rate.type === CommissionType.PERCENTAGE && !rate.percentage){
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'Percentage is required.')
                }else if(rate.type === CommissionType.FIXED && !rate.amount){
                    return this.formatErrors([GlobalError.VALIDATION_ERROR],'Amount is required.')
                }
            }
        }

        return {errors, data, errorMessage};
    }

    async save(input:SaveInstructorCommission) {
        try{
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {rates, orderType, instructorId} = input
            const { instructor }:any = data
            const { currency } = instructor.gym.brand.country
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                await transactionalEntityManager
                    .createQueryBuilder()
                    .delete()
                    .from(InstructorCommissionEntity)
                    .where('instructor_id = :instructorId AND order_type = :orderType', {instructorId, orderType})
                    .execute();

                if(rates.length){
                    const promises = []
                    for (const rate of rates) {
                        const instructorCommission = new InstructorCommissionEntity()
                        instructorCommission.gymId = instructor.gymId
                        instructorCommission.orderType = orderType
                        instructorCommission.instructorId = instructorId
                        instructorCommission.classId = rate.classId
                        instructorCommission.serviceId = rate.serviceId
                        instructorCommission.type = rate.type
                        if(rate.type === CommissionType.FIXED){
                            instructorCommission.amount = rate.amount
                        }else if (rate.type === CommissionType.PERCENTAGE){
                            instructorCommission.percentage = rate.percentage
                        }
                        instructorCommission.currencyCode = currency.code
                        instructorCommission.currencySymbol = currency.symbol
                        promises.push(transactionalEntityManager.save(instructorCommission));
                    }
                    await Promise.all(promises)
                }
            })

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                throw {message: transaction.error};
            }
            return this.successResponse(true);
        }catch (e:any) {
            console.log(e);
            return {errors: [GlobalError.INTERNAL_SERVER_ERROR], message: e.message};
        }
    }

}