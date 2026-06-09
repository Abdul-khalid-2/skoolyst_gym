import BaseModel from '../baseModel';
import Context from '../context';
import {FrozenMembership as FrozenMembershipEntity} from "../../database/entity/FrozenMembership";
import {FreezeInput,FreezeMembershipInput} from "./interface";
import {accessRulesByRoleHierarchy} from "../../shared/directives/DataRoleUtils";
import {GlobalError, GlobalStatusType, OrderType} from "../root/enum";
import moment from "moment";
import {PaymentType} from "../payment-plan/enum";
import {isEmpty} from "class-validator";
import {PaymentPayload} from "../payment/interfaces";
import {createPayment} from "../../shared/lib/paymentUtils";
import {MembershipStatus} from "../membership/enum";
import {Membership} from "../../database/entity/Membership";
import {FrozenStatus} from "./enum";
import {Not} from "typeorm";

export default class FreezeType extends BaseModel {
    repository: any;
    connection: any;
    constructor(connection: any, context:Context) {
        super(connection, connection.getRepository(FrozenMembershipEntity), context);
    }

    async freezeValidate(input:FreezeInput):Promise<{error:any, errorMessage?:string, data?:any}> {
        const { membershipId, freezeTypeId, freezeDate } = input
        const data:any = {
            membership: await this.context.membership._getMembership(membershipId),
            frozenMembership: await this.repository.findOneBy({ membershipId, status: Not(FrozenStatus.INACTIVE) })
        }
        if(!data.membership){
            return { error: GlobalError.RECORD_NOT_FOUND, errorMessage: 'No membership found.', data: null }
        }

        if(data.membership.status === MembershipStatus.FROZEN){
            return { error: GlobalError.NOT_ALLOWED, errorMessage: 'Membership is already frozen.', data: null }
        }

        if(data.frozenMembership?.postFreezeDate && (data.frozenMembership?.postFreezeDate > moment().format('YYYY-MM-DD'))){
            return { error: GlobalError.NOT_ALLOWED, errorMessage: 'Membership is already scheduled to be frozen on '+moment(data.frozenMembership?.postFreezeDate).format('ll'), data: null }
        }

        if(data.membership.status !== MembershipStatus.ACTIVE){
            return { error: GlobalError.NOT_ALLOWED, errorMessage: 'Only active membership can be frozen.', data: null }
        }

        data.brandId = data.membership.membershipPlan.group.brandId
        if (!(await accessRulesByRoleHierarchy(this.context, { brandId:data.brandId }))) {
            return { error: GlobalError.NOT_ALLOWED, data: null, errorMessage: '' }
        }

        data.freezeType = await this.context.freezeType.repository.findOneBy({ id: freezeTypeId, status: GlobalStatusType.ACTIVE })
        if(!data.freezeType){
            return { error: GlobalError.RECORD_NOT_FOUND, errorMessage: 'Freeze type not found.', data: null }
        }
        if(data.freezeType.brandId !== data.brandId) {
            return { error: GlobalError.NOT_ALLOWED, data: null, errorMessage: '' }
        }

        if (moment(data.membership.startDate).startOf("day") > moment(freezeDate)) {
            return { error: GlobalError.VALIDATION_ERROR, errorMessage: 'The freeze date should be greater than or equal to membership start date!', data: null }
        }
        if (moment(data.membership.endDate).startOf("day") < moment(freezeDate)) {
            return { error: GlobalError.VALIDATION_ERROR, errorMessage: 'The freeze date should be less than or equal to membership end date!', data: null }
        }
        if (data.membership.paymentPlan.type === PaymentType.RECURRING) {
            return { error: GlobalError.VALIDATION_ERROR, errorMessage: 'We do not support freezing of recurring plans yet!', data: null }
        }

        if(!isEmpty(data.membership.paymentPlan.customBilling)){
            return { error: GlobalError.VALIDATION_ERROR, errorMessage: 'We do not support freezing of recurring plans yet!', data: null }
        }

        if(!data.membership.paymentPlan.allowFreeze){
            return { error: GlobalError.VALIDATION_ERROR, errorMessage: 'The payment plan does not allow to freeze this membership', data: null }
        }

        return { error: null, data, errorMessage: '' }
    }

    async freeze(input:FreezeInput){
        const { membershipId, freezeTypeId, freezeDate, paymentMethod, cocCardId } = input
        try {
            const { error, errorMessage, data } = await this.freezeValidate(input)
            if(!isEmpty(error)){
                return this.formatErrors([error],errorMessage)
            }
            const { membership, freezeType } = data
            const payload:PaymentPayload = {
                orderId:membershipId,
                orderType: OrderType.MEMBERSHIP_FREEZE,
                orderTypeAction: membership.paymentPlan.type,
                discountedAmount: 0,
                currencyCode: freezeType.currency,
                amount: freezeType.price,
                paymentMethod,
                cocCardId,
                customerId: membership.customerId,
                isInstallmentPayment: membership.paymentPlan.type === PaymentType.INSTALLMENT,
                payload: {
                    gymId: membership.customer.gymId,
                    countryId: membership.membershipPlan.group.brand.country.id,
                    operationName: "Freeze Membership",
                    orderTitle: "Freeze Membership",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
            }

            let paymentUrl:any = null, frozenMembership:any = null
            const paymentResponse: any = await createPayment(this.context,payload);
            if (paymentResponse.errors && Array.isArray(paymentResponse.errors) && paymentResponse.errors.length > 0) {
                throw new Error(paymentResponse.errorMessage);
            } else if (paymentResponse.approved) {
                frozenMembership = await this.freezeMembershipById({ membershipId, freezeTypeId, freezeDate })
            } else if (paymentResponse.paymentUrl) {
                paymentUrl = paymentResponse.paymentUrl;
            }
            return { frozenMembership, paymentUrl }
        }catch (e:any) {
            console.log(e)
            return this.formatErrors([GlobalError.EXCEPTION],e.message)
        }
    }

    async unfreezeValidate(membershipId:string):Promise<{error:any, errorMessage?:string, data?:any}> {
        const data:any = {
            membership: await this.context.membership._getMembership(membershipId),
            frozenMembership: await this.repository.findOneBy({ membershipId, status: Not(FrozenStatus.INACTIVE) })
        }
        if(!data.membership){
            return { error: GlobalError.RECORD_NOT_FOUND, errorMessage: 'No membership found.', data: null }
        }

        if(data.membership.status === MembershipStatus.ACTIVE){
            return { error: GlobalError.NOT_ALLOWED, errorMessage: 'Membership is already active.', data: null }
        }

        if(data.membership.status !== MembershipStatus.FROZEN){
            return { error: GlobalError.NOT_ALLOWED, errorMessage: 'Only active membership can be frozen.', data: null }
        }

        return { error: null, data, errorMessage: '' }
    }

    async unfreeze(membershipId:string) {
        const { error, errorMessage } = await this.unfreezeValidate(membershipId)
        if(!isEmpty(error)){
            return this.formatErrors([error],errorMessage)
        }
        await this.context.membershipUtils.unfreeze(membershipId)
        return { success: true }
    }

    private async freezeMembershipById(input:FreezeMembershipInput){
        const { membershipId, freezeTypeId, freezeDate } = input
        const membership = await this.context.membership.getById(membershipId)
        if(!membership){
            throw Error(GlobalError.RECORD_NOT_FOUND)
        }
        const freezeType = await this.context.freezeType.getById(freezeTypeId)
        if(!freezeType){
            throw Error(GlobalError.RECORD_NOT_FOUND)
        }

        const currentDate = new Date(), promises = []
        let frozenMembership = await this.context.frozenMembership.repository.findOneBy({ membershipId, status: Not(FrozenStatus.INACTIVE) })
        if(!frozenMembership){
            frozenMembership = new FrozenMembershipEntity()
            frozenMembership.membershipId = membershipId
        }

        const status = freezeDate <= currentDate ? MembershipStatus.FROZEN : MembershipStatus.ACTIVE
        frozenMembership.freezeDate = freezeDate
        frozenMembership.unfreezeDate = new Date(moment(freezeDate).add(freezeType.numberDays, 'days').format('YYYY-MM-DD HH:mm:ss'))
        frozenMembership.frozenById = this.context.adminId
        frozenMembership.freezeNoDays = freezeType.numberDays
        frozenMembership.freezePrice = freezeType.price
        frozenMembership.freezeTypeName = freezeType.name
        frozenMembership.freezeTypeId = freezeTypeId
        frozenMembership.postFreezeDate = freezeDate > currentDate ? freezeDate : undefined
        frozenMembership.status = frozenMembership.postFreezeDate ? FrozenStatus.FREEZE : FrozenStatus.UNFREEZE
        promises.push(frozenMembership.save())

        if(status === MembershipStatus.FROZEN){
            promises.push(this.connection
                .createQueryBuilder()
                .update(Membership)
                .set({
                    status,
                    endDate: membership.endDate && freezeDate <= currentDate ? new Date(moment(membership.endDate).add(freezeType.numberDays, 'days').format('YYYY-MM-DD HH:mm:ss')) : undefined
                })
                .where('id = :membershipId', { membershipId })
                .execute())
        }
        await Promise.all(promises)
        return frozenMembership
    }
}