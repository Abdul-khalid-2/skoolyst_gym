import BaseModel from '../baseModel';
import { UserServicePack as UserServicePackEntity } from '../../database/entity/UserServicePack';
import Context from '../context';
import {AssignServicePackInput} from "./interface";
import {v4 as uuidv4} from 'uuid';
import {SessionContract} from "../../database/entity/SessionContract";
import {OrderType, PaymentStatus, PrivateCoachStatus} from "../root/enum";
import {OrderPrivateCoachSession as OrderPrivateCoachSessionEntity} from "../../database/entity/OrderPrivateCoachSession";
import {PrivateCoachSessionStatus} from "../instructor-session/enum";
import {isEmpty} from "class-validator";
import {Gym} from "../../database/entity/Gym";

export default class UserServicePack extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context: Context) {
        super(connection, connection.getRepository(UserServicePackEntity), context);
    }

    async assignServicePacks(input:AssignServicePackInput):Promise<any[]> {
        const { customerId, paymentPlanId, membership, paymentId, gymId } = input
        const instructorServicePacks = input.servicePacks
        const servicePacks = await this.context.servicePack.repository.find({
            relations: ['service','service.brand'],
            where: { paymentPlanId }
        })
        const gym:Gym = await this.context.gym.repository.findOne({
            relations: ['brand','brand.country'],
            where: {id:gymId}
        })
        const promises:any[] = []
        if(servicePacks.length > 0){
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {

                await transactionalEntityManager
                .createQueryBuilder()
                .delete()
                .from(UserServicePackEntity)
                .where('membership_id = :membershipId', {membershipId:membership.id})
                .execute();

                for (const servicePack of servicePacks) {
                    const serviceId = servicePack.serviceId
                    const userServicePack = new UserServicePackEntity()
                    userServicePack.id = uuidv4()
                    userServicePack.customerId = customerId
                    userServicePack.membershipId = membership.id
                    userServicePack.paymentPlanId = paymentPlanId
                    userServicePack.serviceId = servicePack.serviceId
                    userServicePack.serviceQty = servicePack.serviceQty
                    userServicePack.classId = servicePack.classId
                    userServicePack.classQty = servicePack.classQty
                    promises.push(transactionalEntityManager.save(userServicePack))

                    if(serviceId) {
                        const { service } = servicePack
                        for (let i = 0; i < servicePack.serviceQty!; i++) {
                            const sessionContract = new SessionContract();
                            sessionContract.id = uuidv4();
                            sessionContract.gymId = gymId;
                            sessionContract.customerId = customerId;
                            sessionContract.startDate = membership.startDate;
                            sessionContract.endDate = membership.endDate;
                            sessionContract.serviceId = serviceId;
                            sessionContract.instructorId = instructorServicePacks?.find((e:any) => e.serviceId === serviceId)?.instructorId || null;
                            sessionContract.isServicePack = true;
                            sessionContract.isPaid = true;
                            sessionContract.totalCost = Number(service.totalCost);
                            sessionContract.sessionDuration = Number(service.sessionDuration);
                            sessionContract.totalSessions = Number(service.totalSessions);
                            sessionContract.groupNumber = Number(service.groupNumber);
                            sessionContract.userServicePack = userServicePack.id;
                            sessionContract.createdById = this.context.adminId;
                            // Note: we save without transaction so we can generate its invoice in real-time.
                            await sessionContract.save()

                            const input:any = {
                                instructors: [{
                                    instructorId:'',
                                    serviceId,
                                    sessions: [],
                                }],
                                message:'',
                                paymentMethod: { paymentScheme: 'CASH', name:'', imageUrl:'', subText:'', sourceId:''},
                                sessionContract
                            }

                            const {country} = gym.brand
                            const orderPrivateCoach = await this.context.buyAPrivateCoach.createOrderPrivateCoach(customerId, [], input, [service], 0, country, 'ADMIN', sessionContract, null, null, null);
                            if(!orderPrivateCoach){
                                throw Error('Cannot create Order for PT contract');
                            }

                            orderPrivateCoach.paymentStatus = PaymentStatus.SUCCESS;
                            orderPrivateCoach.status = PrivateCoachStatus.ACTIVE;
                            promises.push(transactionalEntityManager.save(orderPrivateCoach))

                            /**
                            * Create booking
                            * */
                            const orderPrivateCoachSession = new OrderPrivateCoachSessionEntity()
                            orderPrivateCoachSession.status = PrivateCoachSessionStatus.INIT
                            orderPrivateCoachSession.amount = 0
                            orderPrivateCoachSession.serviceId = serviceId
                            orderPrivateCoachSession.customerId = customerId
                            orderPrivateCoachSession.sessionContractId = sessionContract.id
                            orderPrivateCoachSession.orderPrivateCoachId = orderPrivateCoach.id
                            promises.push(transactionalEntityManager.save(orderPrivateCoachSession))

                            /**
                            * Record Commission
                            * */
                            if(sessionContract.instructorId){
                                const instructorCommission = await this.context.instructorCommission.repository.findOneBy({instructorId:sessionContract.instructorId, serviceId, orderType: OrderType.PRIVATE_COACH})
                                if(!isEmpty(instructorCommission)){
                                    promises.push(this.context.commission.saveContractCommission({
                                        serviceId, customerId, paymentId,
                                        instructorId:sessionContract.instructorId,
                                        sessionContractId:sessionContract.id
                                    }))
                                }
                            }
                        }
                    }
                }
            })
            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log('transaction.error: ', transaction.error);
            }
        }
        return promises
    }

}