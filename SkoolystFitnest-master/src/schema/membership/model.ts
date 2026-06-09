import BaseModel from '../baseModel';
import {Membership as MembershipEntity} from '../../database/entity/Membership';
import {createLoaders} from './loaders';
import {GlobalError, OrderType, PaymentStatus} from "../root/enum";
import {entries, first, isEmpty, upperFirst} from "lodash";
import {TimeUtils} from "../../shared/lib/timeUtils";
import {PaymentPlanInterval, PaymentType} from "../payment-plan/enum";
import Context from "../context";
import {MembershipStatus} from "./enum";
import {MembershipStatus as CustomerMembershipStatus} from "../customer/enum";
import {PaymentPayload} from "../payment/interfaces";
import {createPayment} from "../../shared/lib/paymentUtils";
import {PaymentError} from "../payment/enum";
import {CancelMembershipInput, GsMessageInput, MembershipFilter, MembershipsParams, OrderPaymentScheme, PayMembershipPendingAmountInput, RefundType, RenewMembershipInput, ServicePackInput} from "./interfaces";
import moment from "moment";
import {membershipActiveStatuses} from "../../shared/lib/util";
import {accessRulesByRoleHierarchy, validateGracePeriod} from "../../shared/directives/DataRoleUtils";
import {Brackets, In} from "typeorm";
import {ChampionType} from "../membership-plan/enum";
import {Gym} from "../../database/entity/Gym";
import {LeadCustomerDuplicate} from "../../database/entity/LeadCustomerDuplicate";
import Money from "../../shared/lib/currency";
import {SessionContract} from "../../database/entity/SessionContract";
import {SessionContractStatus} from "../service/enum";
import {PagingInterface} from "../../interfaces";
import {Status} from "../../database/entity/root/enums";
import WhatsAppReminderQueue from "../../queues/whatsapp-reminder-queue";
import qs from "qs";
import axios from "axios";
import {GUPSHUP_API_URL} from "../../shared/config";
import {PaymentPlan} from "../../database/entity/PaymentPlan";
import {Customer} from "../../database/entity/Customer";

export default class Membership extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context:Context) {
        super(connection, connection.getRepository(MembershipEntity), context);
        this.loaders = createLoaders(this);
    }

    async saveValidate(input:any){
        let errors:any = [], errorMessage = null, customAmount:any = input.customAmount ? Number(input.customAmount) : 0
        const data:any = {
            membershipPlan: await this.context.membershipPlan.repository.findOne({
                relations: ['group','group.brand','group.brand.country'],
                where: { id: input.membershipPlanId }
            }),
            paymentPlan: await this.context.paymentPlan.repository.findOne({
                relations: ['servicePacks','servicePacks.service'],
                where: {id:input.paymentPlanId}
            }),
            customer: await this.context.customer.repository.findOne({
                relations: ['gym','lead'],
                where: { id: input.customerId }
            }),
            admin: await this.context.admin.repository.findOneBy({id:input.adminId || this.context.adminId}),
        }

        for (const [key, value] of entries(data)) {
            if (!value) {
                return this.formatErrors([GlobalError.RECORD_NOT_FOUND],`${upperFirst(key.toLowerCase())} not found.`)
            }
        }

        if(input.discountId){
            data.discount = await this.context.discount.getById(input.discountId)
            if(!data.discount) {
                return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Discount not found')
            }
            if(data.discount.brandId !== data.membershipPlan.group.brandId){
                errors.push(GlobalError.NOT_ALLOWED);
                return { errors, errorMessage };
            }
        }

        if (input.paid) {
            if (input.adminId == null || input.userId == null) {
                return this.formatErrors([GlobalError.REQUIRED_FIELDS_MISSING],'Customer or admin ID is missing.')
            }
        }

        const validateServicePacks = await this.validateServicePacks(data.paymentPlan,input.servicePacks,customAmount)
        if(!validateServicePacks.status){
            return validateServicePacks
        }

        return { errors, errorMessage, data };
    }

    async customerMemberships(paging:PagingInterface, params:MembershipsParams){
        const {gymId, customerId} = params
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: gymId}))) {
            return [];
        }

        const gym:Gym = await this.context.gym.repository.findOne({
            relations: ['brand'],
            where: { id: gymId }
        })

        let customerIds:string[] = []
        const champAppId = gym.brand.appId

        const lcd:LeadCustomerDuplicate[] = await this.context.leadCustomerDuplicate.repository.find({
            where: [{ customerId: customerId },{ duplicateCustomerId: customerId }]
        })
        if(lcd.length > 0){
            customerIds = [first(lcd)!.customerId,...lcd.map((e:any) => e.duplicateCustomerId)]
        }else{
            customerIds = [customerId]
        }

        const query = await this.context.membership.repository
            .createQueryBuilder("m")
            .leftJoinAndSelect("m.gym", "gym")
            .leftJoinAndSelect("m.customer", "customer")
            .leftJoinAndSelect("m.createdBy", "createdBy")
            .leftJoinAndSelect("m.membershipPlan", "membershipPlan")
            .leftJoinAndSelect("m.paymentPlan", "paymentPlan")
            .where("m.status != :inactiveStatus", { inactiveStatus: MembershipStatus.INACTIVE })
            .andWhere(new Brackets( _qb => {
                _qb.where('m.is_champion = false AND customer_id = :customerId', { customerId })
                .orWhere(new Brackets( __qb => {
                    __qb.where('m.is_champion = true AND customer_id IN (:...customerIds) ',{ customerIds })
                        .andWhere(new Brackets( qb => {
                            qb.andWhere("m.champion_type = :universalType AND m.champ_app_id = :champAppId", { universalType: ChampionType.UNIVERSAL, champAppId })
                                .orWhere(new Brackets(subQb => {
                                    subQb.where("m.champion_type = :domesticType AND m.champ_app_id = :champAppId", { domesticType: ChampionType.DOMESTIC, champAppId })
                                        .andWhere("gym.brand_id = :brandId", { brandId: gym.brand.id });
                                }))
                                .orWhere(new Brackets(subQb => {
                                    subQb.where("m.champion_type = :customType AND m.champ_app_id = :champAppId", { customType: ChampionType.CUSTOM, champAppId })
                                        .andWhere(new Brackets(innerQb => {
                                            innerQb.where(":gymId = ANY(m.custom_gym_ids)", { gymId: gym.id })
                                                .orWhere("gym.id = :gymId::uuid", { gymId: gym.id });
                                        }));
                                }));
                        }))
                }))
            }))
            .select([
                "m",
                "gym",
                "customer",
                "createdBy",
                "membershipPlan.id",
                "membershipPlan.name",
                "paymentPlan.id",
                "paymentPlan.name",
            ])
        const results = await this.paginator(query, paging)
        if(results.list.length){
            results.list = await this.context.membershipUtils.bindCustomGymsInMemberships(results.list)
        }

        return results
    }

    async index(paging:PagingInterface, params:MembershipFilter){
        const {gymId, customerId, status, endedSinceDays, endingInDays} = params
        if (!(await accessRulesByRoleHierarchy(this.context, {gymId}))) {
            return [];
        }
        const gym:Gym = await this.context.gym.repository.findOne({
            relations: ['brand'],
            where: { id: gymId }
        })
        const champAppId = gym.brand.appId
        const now = moment().toISOString()
        const query = await this.context.membership.repository
            .createQueryBuilder("m")
            .leftJoinAndSelect("m.gym", "gym")
            .leftJoinAndSelect("m.customer", "customer")
            .leftJoinAndSelect("customer.country", "country")
            .leftJoinAndSelect("m.createdBy", "createdBy")
            .leftJoinAndSelect("m.membershipPlan", "membershipPlan")
            .leftJoinAndSelect("m.paymentPlan", "paymentPlan")
            .where("m.status != :inactiveStatus", { inactiveStatus: MembershipStatus.INACTIVE })
            .andWhere(new Brackets( _qb => {
                _qb.where('m.is_champion = false AND m.gym_id = :gymId',{gymId: params.gymId})
                    .orWhere(new Brackets( __qb => {
                        __qb.where('m.is_champion = true')
                            .andWhere(new Brackets( qb => {
                                qb.andWhere("m.champion_type = :universalType AND m.champ_app_id = :champAppId", { universalType: ChampionType.UNIVERSAL, champAppId })
                                    .orWhere(new Brackets(subQb => {
                                        subQb.where("m.champion_type = :domesticType AND m.champ_app_id = :champAppId", { domesticType: ChampionType.DOMESTIC, champAppId })
                                            .andWhere("gym.brand_id = :brandId", { brandId: gym.brand.id });
                                    }))
                                    .orWhere(new Brackets(subQb => {
                                        subQb.where("m.champion_type = :customType AND m.champ_app_id = :champAppId", { customType: ChampionType.CUSTOM, champAppId })
                                            .andWhere(new Brackets(innerQb => {
                                                innerQb.where(":gymId = ANY(m.custom_gym_ids)", { gymId: gym.id })
                                                    .orWhere("gym.id = :gymId::uuid", { gymId: gym.id });
                                            }));
                                    }));
                            }))
                    }))
            }))
            .select([
                "m",
                "gym",
                "country",
                "customer",
                "createdBy",
                "membershipPlan.id",
                "membershipPlan.name",
                "paymentPlan.id",
                "paymentPlan.name",
            ])
        if(endingInDays) {
            const futureDate = moment().add(endingInDays, 'days').toISOString();
            query.andWhere("m.end_date BETWEEN :now AND :futureDate", {
                now,
                futureDate,
            });
        }else if (endedSinceDays) {
            const pastDate = moment().subtract(endedSinceDays, 'days').toISOString();
            query.andWhere("m.end_date <= :pastDate", {pastDate});
        }
        if(status){
            query.andWhere("m.status = :status", {status});
        }
        if(customerId){
            let customerIds = []
            const lcd:LeadCustomerDuplicate[] = await this.context.leadCustomerDuplicate.repository.find({
                where: [{ customerId },{ duplicateCustomerId: customerId }]
            })
            if(lcd.length > 0){
                customerIds = [first(lcd)!.customerId,...lcd.map((e:any) => e.duplicateCustomerId)]
            }else{
                customerIds = [customerId]
            }
            query.andWhere("m.customerId IN(:...customerIds)", { customerIds })
        }
        const results = await this.paginator(query, paging)
        if(results.list.length){
            results.list = await this.context.membershipUtils.bindCustomGymsInMemberships(results.list)
        }

        const customerIds = results.list.map((e:any) => e.customerId)
        const lcds = await this.context.leadCustomerDuplicate.repository.createQueryBuilder('lcd')
            .innerJoinAndSelect('lcd.duplicateCustomer', 'duplicateCustomer')
            .where('(lcd.customer_id IN (:...customerIds) OR lcd.duplicate_customer_id IN (:...customerIds)) AND lcd.gym_id = :gymId', {
                customerIds,
                gymId: params.gymId,
            })
            .getMany();

        for (let i = 0; i < results.list.length; i++) {
            results.list[i].leadCustomerDuplicate = lcds.find((e:LeadCustomerDuplicate) => e.customerId === results.list[i].customerId || e.duplicateCustomerId === results.list[i].customerId)
        }
        return results
    }

    async purchaseMembership(input:any) {
        let promises:any[] = [], paymentUrl:string|null = null
        try{
            const {errors, errorMessage, data} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage)
            }
            const { customerId, paymentPlanId, membershipPlanId, paymentMethod } = input
            const customAmount = input.customAmount ? Number(input.customAmount) : null
            const { paymentPlan, customer, membershipPlan } = data
            const brand = membershipPlan.group.brand
            const country = brand.country
            const startDate = input.startDate
            const includeJoiningFee = input.includeJoiningFee
            const endDate = input.endDate || TimeUtils.calculateEndDate(paymentPlan, startDate) || undefined

            // payment plan
            const installmentRounds = paymentPlan.installmentRounds ?? 1;
            const installmentAmount = paymentPlan.installmentAmount ?? 0;
            const surcharge = paymentPlan.surcharge ?? 0;
            const price = paymentPlan.price ?? 0;

            let amountToPay:any = 0, membershipPrice = 0, discountedAmount:any
            let discountDetails:any, isSplitPayment = false, installments:number[] = []

            switch (paymentPlan.type) {
                case PaymentType.RECURRING: {
                    return this.formatErrors([GlobalError.NOT_ALLOWED],'We donot support recurring memberships yet')
                }
                case PaymentType.SINGLE: {
                    amountToPay += includeJoiningFee ? (paymentPlan?.joiningFee ?? 0) : 0 ;
                    amountToPay += paymentPlan?.price ?? 0;
                    membershipPrice = amountToPay;
                    const [calculateDiscountAmount, calculateDiscountDetails] = await this.calculateDiscount(amountToPay, input.discountId)
                    discountedAmount = calculateDiscountAmount;
                    discountDetails = calculateDiscountDetails;
                    if(customAmount){
                        isSplitPayment = false
                    }else{
                        isSplitPayment = input.amount !== undefined && input.amount < (discountedAmount ?? amountToPay)
                    }
                    amountToPay = isSplitPayment ? input.amount : (discountedAmount ?? amountToPay);
                    break;
                }
                case PaymentType.INSTALLMENT: {
                    membershipPrice = price;
                    const [calculateDiscountAmount, calculateDiscountDetails] = await this.calculateDiscount(price, input.discountId)
                    discountedAmount = calculateDiscountAmount;
                    discountDetails = calculateDiscountDetails;

                    const discountInstallmentAmountPercentage = discountedAmount ? ((price - discountedAmount) / price ) * 100 : 0
                    installments = Array(installmentRounds - 1).fill(discountInstallmentAmountPercentage ? (installmentAmount - ( (installmentAmount / 100) * discountInstallmentAmountPercentage)):installmentAmount)

                    const sumOfInstallments = installments.reduce((accumulator, currentValue) => {
                        return accumulator + currentValue;
                    }, 0);

                    const lastInstallment = (discountedAmount ? discountedAmount : price) - sumOfInstallments;
                    installments.push(lastInstallment);
                    installments[0] = installments[0] + surcharge;
                    amountToPay = installments[0];
                    break;
                }
            }

            if(isSplitPayment && paymentPlan.type === PaymentType.RECURRING){
                return this.formatErrors([GlobalError.NOT_ALLOWED],'Split payment not allowed for recurring payment.')
            }

            if(isSplitPayment || paymentPlan.type === PaymentType.INSTALLMENT) {
                const previousMemberships = await this.context.membership.repository.findOneBy({customerId, status: MembershipStatus.PENDING_PAYMENT})
                if(previousMemberships) {
                    return this.formatErrors([GlobalError.NOT_ALLOWED], 'Customer have a previous membership not paid.')
                }
            }

            /**
             *  Validate tenure if user has any membership associated within the brand.
             * */
            const { member, message } = await this.context.membershipUtils.checkRelatedMembershipExists({gymId: customer.gymId,customerId,startDate,endDate})
            if(member){
                return this.formatErrors([GlobalError.NOT_ALLOWED], message)
            }

            const membership = new MembershipEntity()
            const membershipCode = input.membershipCode ? input.membershipCode : await this.context.membershipUtils.getMembershipCode({brandName:brand.name,gymName:customer.gym.name,prefix:customer.gym.prefix,membershipPlanId:input.membershipPlanId})

            const billing = await this.context.payment.billingTotal({orderType:OrderType.MEMBERSHIP, customerId, membershipPlanId, paymentPlanId, includeJoiningFee, customAmount})

            const {subtotal, total, tax, discount, items}:any = billing.data
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                membership.name = membershipPlan.name
                membership.status = MembershipStatus.INACTIVE
                membership.membershipCode = membershipCode
                membership.startDate = startDate
                membership.endDate = endDate || undefined
                membership.qrCode = this.context.membershipUtils.cryptoRandomString(255)
                membership.price = items[0]?.price
                membership.subtotal = subtotal;
                membership.total = total;
                membership.discountedAmount = discount?.discountAmount || 0;
                membership.joiningFee = Number(items[0]?.joiningFee)
                membership.taxRate = tax.rate;
                membership.totalTax = tax.amount;
                membership.installmentSurcharge = surcharge
                membership.paymentType = paymentPlan.type
                membership.chargeOnFirst = paymentPlan.chargeOnFirst
                membership.giftPeriodFree = paymentPlan.giftPeriodFree
                membership.recursionPeriod = paymentPlan.recursionPeriod
                membership.recursionDuration = paymentPlan.recursionDuration
                membership.gracePeriodDays = paymentPlan.gracePeriodDays
                membership.allowFreeze = paymentPlan.allowFreeze
                membership.paymentPlanId = paymentPlan.id
                membership.customerId = customerId
                membership.membershipPlanId = membershipPlan.id
                membership.gymId = customer.gym.id
                membership.createdById = input?.adminId || this.context.adminId
                membership.externalId = input.externalId || null
                membership.isChampion = membershipPlan.isChampion
                membership.championType = membershipPlan.championType
                membership.champAppId = membershipPlan.champAppId
                membership.customGymIds = membershipPlan.customGymIds
                await transactionalEntityManager.save(membership);
            })

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log('transaction.error: ', transaction.error);
                return this.formatErrors([PaymentError.TRANSACTION_EXCEPTION], transaction.error)
            }

            /**
             * Make payment
             * */
            const payload:PaymentPayload = {
                orderId:membership.id,
                orderType: OrderType.MEMBERSHIP,
                orderTypeAction: paymentPlan.type,
                discountedAmount: discount?.discountAmount || 0,
                totalTax: tax.amount,
                taxRate: tax.rate,
                currencyCode: country.currency.code,
                currencySymbol: country.currency.symbol,
                subtotal,
                amount: input.amount,
                paymentMethod,
                cocCardId: input.cocCardId,
                customerId,
                isSplitPayment,
                isInstallmentPayment: paymentPlan.type === PaymentType.INSTALLMENT,
                payload: {
                    gymId: customer.gymId,
                    countryId: country.id,
                    operationName: "Purchase membership",
                    orderTitle: "Private membership",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
                joiningFee: membership.joiningFee,
            }
            const paymentResponse: any = await createPayment(this.context,payload);
            if (paymentResponse.errors && Array.isArray(paymentResponse.errors) && paymentResponse.errors.length > 0) {
                throw new Error(paymentResponse.errorMessage);
            } else if (paymentResponse.approved) {
                const { memberShipStatus, pendingAmount } = !customAmount ? await this.calculateMembershipStatus(await this._getMembership(membership.id),payload): { memberShipStatus: MembershipStatus.ACTIVE, pendingAmount: 0 }
                membership.status = memberShipStatus
                membership.pendingAmount = pendingAmount
                membership.paymentMethodId = paymentResponse.paymentMethod.id
                promises.push(membership.save())
                if(membership.status === MembershipStatus.ACTIVE){
                    customer.membershipStatus = CustomerMembershipStatus.MEMBER
                    promises.push(customer.save())
                }
                if(membershipActiveStatuses().includes(memberShipStatus)) {
                    promises.push(this.context.userServicePack.assignServicePacks({ customerId, paymentPlanId:paymentPlan.id, gymId: customer.gym.id, membership, servicePacks: input.servicePacks, paymentId:paymentResponse.payment.id }))
                }
                await Promise.all(promises)
                await this.context.lead.syncLeadWithBrandGyms(membership.gymId,customerId)
            } else if (paymentResponse.paymentUrl) {
                paymentUrl = paymentResponse.paymentUrl;
            }

            return {membership, paymentUrl, status: true};
        }catch (e:any) {
            console.log(e)
            return this.formatErrors([GlobalError.EXCEPTION], e.message)
        }
    }

    private async calculateDiscount(totalAmount:number, discountId:string){
        let discountedAmount: number | null = null;
        let discountDetails = null;

        if(discountId) {
            discountDetails = await this.context.discount.getById(discountId);
            let discountValue = 0
            if(discountDetails.percentage) {
                discountValue = totalAmount * (discountDetails.percentage/100);
                if(discountDetails.maxLimit && discountValue > discountDetails.maxLimit) {
                    discountValue = discountDetails.maxLimit;
                }
            }

            if(discountDetails.percentage) {
                discountedAmount = totalAmount - discountValue;
            } else {
                discountedAmount = totalAmount - discountDetails.fixedAmount;
            }
            discountedAmount = discountedAmount >= 0 ? discountedAmount :  0;
        }
        return [discountedAmount, discountDetails]
    }

    async _getMembership(id:string){
        return this.context.membership.repository.findOne({
            relations: ['customer','gym','paymentPlan','membershipPlan','userServicePacks','membershipPlan.group','membershipPlan.group.brand','membershipPlan.group.brand.country'],
            where: { id }
        })
    }

    async payMembershipPendingAmount(input:PayMembershipPendingAmountInput) {
        const { membershipId, paymentMethod, cocCardId, payRemaining, amount } = input
        try{
            const membership = await this._getMembership(membershipId)
            if(!membership){
                return this.formatErrors([GlobalError.RECORD_NOT_FOUND], 'Record not found.')
            }
            if (membership.status == MembershipStatus.ACTIVE || membership.pendingAmount <= 0) {
                return this.formatErrors([GlobalError.NOT_ALLOWED], 'Dues already cleared!')
            }
            if (!payRemaining && !amount) {
                return this.formatErrors([GlobalError.EXCEPTION], 'Enter custom amount or pay remaining balance.')
            }

            let amountToPay: number|any,  payment;
            if(membership?.paymentPlan?.type === PaymentType.INSTALLMENT){
                const installment = await this.context.payment.repository.findOneBy({ orderId: membership.id, orderType: OrderType.MEMBERSHIP, paymentStatus: PaymentStatus.SUCCESS });
                if(installment){
                    payment = installment;
                    amountToPay = installment.amount ?? 0;
                } else {
                    return this.formatErrors([GlobalError.EXCEPTION], 'There are no pending installments for this Membership.')
                }
            } else {
                const pendingAmount = Number(membership.pendingAmount)
                amountToPay = payRemaining ? pendingAmount : input.amount
                if(amountToPay > pendingAmount){
                    return this.formatErrors([GlobalError.EXCEPTION], 'Amount exceeds pending amount.')
                }
            }

            /**
             * Make payment
             * */
            const payload:PaymentPayload = {
                orderId:membership.id,
                orderType: OrderType.MEMBERSHIP,
                orderTypeAction: membership.paymentPlan.type,
                discountedAmount: membership.discountedAmount,
                pendingAmount: membership.pendingAmount,
                totalTax: membership.totalTax,
                taxRate: membership.taxRate,
                currencyCode: membership.membershipPlan.group.brand.country.currency.code,
                currencySymbol: membership.membershipPlan.group.brand.country.currency.symbol,
                subtotal: membership.subtotal,
                amount: amountToPay,
                paymentMethod:paymentMethod,
                cocCardId,
                customerId: membership.customerId,
                isInstallmentPayment: membership.paymentPlan.type === PaymentType.INSTALLMENT,
                payload: {
                    gymId: membership.customer.gymId,
                    countryId: membership.membershipPlan.group.brand.country.id,
                    operationName: "Membership installment",
                    orderTitle: "Membership installment",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
            }

            const paymentResponse: any = await createPayment(this.context,payload);
            let paymentUrl
            if (paymentResponse.errors && Array.isArray(paymentResponse.errors) && paymentResponse.errors.length > 0) {
                throw new Error(paymentResponse.errorMessage);
            } else if (paymentResponse.approved) {
                const { memberShipStatus, startDate, pendingAmount } = await this.calculateMembershipStatus(membership,payload)
                const promises = []
                membership.status = memberShipStatus
                membership.startDate = startDate
                membership.pendingAmount = pendingAmount
                promises.push(membership.save())
                if(membershipActiveStatuses().includes(memberShipStatus)) {
                    const { customerId, paymentPlanId } = membership
                    promises.push(await this.context.userServicePack.assignServicePacks({ customerId, paymentPlanId, membership }))
                }
                await Promise.all(promises)
            } else if (paymentResponse.paymentUrl) {
                paymentUrl = paymentResponse.paymentUrl;
            }

            return {membership, paymentUrl, status: true};
        }catch (e:any) {
            console.log(e)
            return this.formatErrors([GlobalError.EXCEPTION], e.message)
        }
    }

    async calculateMembershipStatus(membership:MembershipEntity, payload:PaymentPayload ) {
        const { isSplitPayment, isInstallmentPayment } = payload
        const succeededPayments = (await this.context.payment.repository.findBy({ orderId: membership.id, orderType: OrderType.MEMBERSHIP, paymentStatus: PaymentStatus.SUCCESS })).map((payment:{amount:number}) => payment.amount) ?? [];
        const paidAmount = succeededPayments.map((payment:any) => parseFloat(payment)).reduce((accumulator:number, currentValue:number) => accumulator + currentValue, 0);
        
        let totalPrice:number = membership.total;
        totalPrice += isInstallmentPayment ? (membership.installmentSurcharge || 0) : 0;

        const allowMembershipOnFullPayment = membership.gym.allowMembershipOnFullPayment === true;
        const isFullPayment = paidAmount >= totalPrice

        let memberShipStatus, pendingAmount = 0, startDate = membership.startDate

        if (isFullPayment && isSplitPayment && allowMembershipOnFullPayment) {
            if (moment(membership.startDate).isAfter(moment())) {
                memberShipStatus = MembershipStatus.UPCOMING;
            } else {
                startDate = new Date();
                memberShipStatus = MembershipStatus.ACTIVE;
            }
        } else if (isFullPayment) {
            if (moment(membership.startDate).isAfter(moment())) {
                memberShipStatus = MembershipStatus.UPCOMING;
            } else {
                memberShipStatus = MembershipStatus.ACTIVE;
            }
        } else {
            memberShipStatus = MembershipStatus.PENDING_PAYMENT;
            pendingAmount = totalPrice - paidAmount;
        }

        return { memberShipStatus, pendingAmount, startDate }
    }

    async cancelMembership(input:CancelMembershipInput){
        const { membershipId, note, refundType } = input
        let refundAmount = input.refundAmount, errorMessage:any = null, status = false
        const membership = await this._getMembership(membershipId)
        const validStatuses = [
            MembershipStatus.ACTIVE,
            MembershipStatus.UPCOMING,
            MembershipStatus.PENDING_PAYMENT
        ];
        if (!membership || !validStatuses.includes(membership.status)) {
            return this.formatErrors([GlobalError.EXCEPTION], 'No active membership found.');
        }

        /**
         * Validate role permissions
         * */
        if (!(await accessRulesByRoleHierarchy(this.context, { gymId: membership.gymId }))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED], 'Permission denied!');
        }

        const { country } = membership.membershipPlan.group.brand
        const currency = country.currency.code

        /**
         * Validate membership and its amount
         * */
        const payments = await this.context.payment.repository.findBy({ orderType: OrderType.MEMBERSHIP, orderId: membership.id, paymentStatus: In([PaymentStatus.SUCCESS, PaymentStatus.REFUNDED]) })
        if (isEmpty(payments)) {
            return this.formatErrors([GlobalError.VALIDATION_ERROR], 'No valid payment found for this membership!');
        }
        const paidAmount:number = payments.reduce((total:number, obj:any) => total + parseFloat(obj.amount), 0);
        if (refundType === RefundType.CUSTOM && refundAmount && refundAmount > paidAmount) {
            return this.formatErrors([GlobalError.VALIDATION_ERROR], 'Refund amount cannot exceed the membership price.');
        }
        if (refundAmount && Money.respectCurrencyPresision(refundAmount, currency)) {
            return this.formatErrors([GlobalError.VALIDATION_ERROR], `The Refunded amount will be rounded! Please set an amount with ${Money.getCurrencyPrecision(currency)} decimal digits!`);
        }

        /**
         * Validate grace period based on user role
         * */
        const { gracePeriodCancellation }:any = membership.membershipPlan
        const grantPermission = validateGracePeriod(gracePeriodCancellation);
        if (!grantPermission) {
            return this.formatErrors([GlobalError.NOT_ALLOWED], `Membership cancellations are allowed only within the first ${gracePeriodCancellation} days of each month.`);
        }

        if (refundType === RefundType.NO_REFUND) {
            refundAmount = 0;
        } else if (refundType === RefundType.FULL_REFUND) {
            refundAmount = paidAmount;
        } else if (refundType === RefundType.CUSTOM) {
            refundAmount = refundAmount || paidAmount;
        }

        /**
        * Make refund
        * */
        if(refundType !== RefundType.NO_REFUND){
            const payload:PaymentPayload = {
                orderId:membership.id,
                orderType: OrderType.MEMBERSHIP,
                discountedAmount: 0,
                currencyCode: country.currency.code,
                currencySymbol: country.currency.symbol,
                amount: (refundAmount)*-1,
                paymentMethod:{
                    paymentScheme: OrderPaymentScheme.CASH,
                },
                customerId: membership.customerId,
                payload: {
                    gymId: membership.customer.gymId,
                    countryId: membership.membershipPlan.group.brand.country.id,
                    operationName: "Cancel Membership",
                    orderTitle: "Cancel Membership",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                    note
                },
                customerInitiated: true,
            }

            const paymentResponse:any = await createPayment(this.context,payload);
            if (paymentResponse.errors && Array.isArray(paymentResponse.errors) && paymentResponse.errors.length > 0) {
                errorMessage = paymentResponse.errorMessage
            } else if (paymentResponse.approved) {
                const promises = []
                membership.status = MembershipStatus.CANCELLED
                membership.pendingAmount = 0
                promises.push(membership.save())
                const uspIds = membership.userServicePacks.map((e:{id:string}) => e.id)
                if(uspIds.length > 0){
                    promises.push(this.connection
                        .createQueryBuilder()
                        .update(SessionContract)
                        .set({ status: SessionContractStatus.CANCELED })
                        .where('customer_id = :customerId AND user_service_pack IN (:...uspIds)', { customerId:membership.customerId, uspIds })
                        .execute())
                    const sessionContracts = await this.context.sessionContract.repository.findBy({
                        customerId:membership.customerId,
                        userServicePack: In(uspIds)
                    })
                    /**
                    * Refund PT Contract Commission
                    * */
                    for (const sessionContract of sessionContracts) {
                        promises.push(this.context.commission.refundCommission({
                            sessionContractId: sessionContract.id,
                            gymProfitPercentage: ((membership.price - refundAmount)/membership.price)*100
                        }))
                    }
                }
                status = true
                await Promise.all(promises)
            }
        }else{
            membership.status = MembershipStatus.CANCELLED
            membership.pendingAmount = 0
            await membership.save()
            status = true
        }

        return { status, refundAmount, currency, errorMessage }
    }

    async getAnyActiveMembership(customerId: string) {
        const todayStart = moment().startOf('day').format('YYYY-MM-DD HH:mm:ss');
        const todayEnd = moment().endOf('day').format('YYYY-MM-DD HH:mm:ss');

        return this.repository.createQueryBuilder('m')
            .where('m.customerId = :customerId', { customerId })
            .andWhere('m.startDate <= :todayEnd AND m.endDate >= :todayStart', {
                todayEnd,
                todayStart
            })
            .andWhere('m.status = :status', { status: MembershipStatus.ACTIVE })
            .getOne();
    }

    /**
    * Fetch memberships being expired 2 days prior expiry
    * */
    async membershipsExpiringSoon() {
        const today = new Date();
        const twoDaysLater = new Date();
        twoDaysLater.setDate(today.getDate() + 2);

        return this.repository
            .createQueryBuilder('membership')
            .innerJoin('membership.gym', 'gym')
            .innerJoin('gym.brand', 'brand')
            .innerJoin('brand.country', 'country')
            .innerJoin('membership.customer', 'customer')
            .leftJoin('membership.notification', 'notify')
            .where('membership.status = :status', { status: MembershipStatus.ACTIVE })
            .andWhere('notify.id IS NULL')
            .andWhere('gym.status = :gymStatus', { gymStatus: Status.ACTIVE })
            .andWhere('gym.gs_reminder = true')
            .andWhere('gym.gs_api_key IS NOT NULL')
            .andWhere('gym.gs_source_no IS NOT NULL')
            .andWhere('gym.gs_source_name IS NOT NULL')
            .andWhere('gym.gs_template IS NOT NULL')
            .andWhere('membership.payment_type = :paymentType', { paymentType: PaymentType.SINGLE })
            .andWhere('membership.end_date BETWEEN :today AND :twoDaysLater', {
                today: today.toISOString(),
                twoDaysLater: twoDaysLater.toISOString(),
            })
            .andWhere(
                `(CASE 
                WHEN membership.recursion_period = :day THEN 1
                WHEN membership.recursion_period = :week THEN 7
                WHEN membership.recursion_period = :month THEN 30
                WHEN membership.recursion_period = :year THEN 365
                ELSE 0
            END) * membership.recursion_duration >= 28`,
                {
                    day: PaymentPlanInterval.DAY,
                    week: PaymentPlanInterval.WEEK,
                    month: PaymentPlanInterval.MONTH,
                    year: PaymentPlanInterval.YEAR,
                }
            )
            .limit(15)
            .select([
                'membership.id', 'membership.endDate',
                'gym.id', 'gym.gsApiKey', 'gym.gsSourceNo', 'gym.gsSourceName', 'gym.gsTemplate',
                'customer.id', 'customer.firstName', 'customer.phoneCode', 'customer.phoneNumber',
                'brand.id', 'country.id', 'country.timezones'
            ])
            .getMany();
    }

    /**
     * Validate service packs
     * */
    async validateServicePacks(paymentPlan:PaymentPlan,servicePackInput:ServicePackInput[],customAmount = 0){
        const servicePacks = paymentPlan.servicePacks
        const price = customAmount || paymentPlan.price
        if(servicePacks.length){
            const serviceIds = servicePacks.filter((e:any) => e.service.commissionable).map((e:any) => e.serviceId)
            const instructorIds = servicePackInput.filter((e:any) => !isEmpty(e.instructorId)).map((e:any) => e.instructorId)
            const _serviceIds = servicePackInput.filter((e:any) => !isEmpty(e.serviceId)).map((e:any) => e.serviceId)
            if(serviceIds.length !== instructorIds.length || serviceIds.length !== _serviceIds.length){
                return this.formatErrors([GlobalError.REQUIRED_FIELDS_MISSING],'Instructor for service pack is required')
            }
            let commissionAmount = 0
            for (const servicePack of servicePackInput) {
                const _commissionAmount = await this.context.commission.getContractCommissionAmount(servicePack)
                commissionAmount+=_commissionAmount
            }
            if(commissionAmount>=price){
                return this.formatErrors([GlobalError.EXCEPTION],'Instructor commission is exceeding membership cost.')
            }
        }
        return { data: {}, errors: [], status: true, errorMessage: '' }
    }

    async validateRenewMembership(input:RenewMembershipInput) {
        let errors:any = [], errorMessage:string = '', data:any = {}
        const { membershipId } = input
        const customAmount:any = input.customAmount ? Number(input.customAmount) : 0
        data.membership = await this.context.membership.repository.findOne({
            relations: ['paymentPlan','paymentPlan.servicePacks','paymentPlan.servicePacks.service','notification','membershipPlan','membershipPlan.group','membershipPlan.group.brand','membershipPlan.group.brand.country'],
            where: { id: membershipId }
        })
        if(!data.membership){
            return this.formatErrors([GlobalError.RECORD_NOT_FOUND],'Membership not found')
        }
        if (!(await accessRulesByRoleHierarchy(this.context, { gymId: data.membership.gymId }))) {
            return this.formatErrors([GlobalError.NOT_ALLOWED], 'Permission denied!');
        }
        if(![MembershipStatus.ACTIVE,MembershipStatus.ENDED].includes(data.membership.status)){
            return this.formatErrors([GlobalError.NOT_ALLOWED], 'Only active and expired memberships can be renewed.');
        }

        const validateServicePacks = await this.validateServicePacks(data.membership.paymentPlan,input.servicePacks,customAmount)
        if(!validateServicePacks.status){
            return validateServicePacks
        }

        return { data, errors, errorMessage }
    }

    async renewMembership(input:RenewMembershipInput){
        try {
            const {errors, errorMessage, data} = await this.validateRenewMembership(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage)
            }
            const { membership }:any = data
            const { paymentPlan, membershipPlan, customerId, membershipPlanId, paymentPlanId } = membership
            const country = membershipPlan.group.brand.country
            const customAmount = input.customAmount ? Number(input.customAmount) : null
            const billing = await this.context.payment.billingTotal({orderType:OrderType.MEMBERSHIP_RENEW, customerId,membershipId:membership.id, membershipPlanId, paymentPlanId, customAmount})
            const {subtotal, total, tax, discount, items}:any = billing.data

            /**
             * Make payment
             * */
            const payload:PaymentPayload = {
                orderId:membership.id,
                orderType: OrderType.MEMBERSHIP,
                orderTypeAction: paymentPlan.type,
                discountedAmount: discount?.discountAmount || 0,
                totalTax: tax.amount,
                taxRate: tax.rate,
                currencyCode: country.currency.code,
                currencySymbol: country.currency.symbol,
                subtotal,
                amount: total,
                paymentMethod: input.paymentMethod,
                cocCardId: input.cocCardId,
                customerId,
                isInstallmentPayment: paymentPlan.type === PaymentType.INSTALLMENT,
                payload: {
                    gymId: membership.gymId,
                    countryId: country.id,
                    operationName: "Purchase membership",
                    orderTitle: "Private membership",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
                joiningFee: 0,
            }
            const paymentResponse: any = await createPayment(this.context,payload);
            let promises = [], paymentUrl:any = null;
            if (paymentResponse.errors && Array.isArray(paymentResponse.errors) && paymentResponse.errors.length > 0) {
                throw new Error(paymentResponse.errorMessage);
            } else if (paymentResponse.approved) {
                membership.price = items[0]?.price
                membership.subtotal = subtotal;
                membership.total = total;
                const date = membership.status === MembershipStatus.ACTIVE ? moment(membership.endDate) : moment(membership.endDate)

                promises.push(this.repository.createQueryBuilder().update(Customer).set({
                    membershipStatus: CustomerMembershipStatus.MEMBER,
                }).where({id: customerId}).execute())

                // Use provided endDate if available, otherwise calculate based on payment plan
                if (input.endDate) {
                    membership.endDate = input.endDate;
                } else {
                    membership.endDate = TimeUtils.calculateEndDate(paymentPlan, date);
                }
                
                membership.status = MembershipStatus.ACTIVE
                membership.paymentMethodId = paymentResponse.paymentMethod.id
                promises.push(membership.save())
                if(membership.notification){
                    promises.push(this.context.membershipNotification.repository.delete(membership.notification.id))
                }
                promises.push(this.context.userServicePack.assignServicePacks({ customerId, paymentPlanId:paymentPlan.id, gymId: membership.gymId, membership, servicePacks:input.servicePacks, paymentId:paymentResponse.payment.id }))
                await Promise.all(promises)
                await this.context.lead.syncLeadWithBrandGyms(membership.gymId,customerId)
            } else if (paymentResponse.paymentUrl) {
                paymentUrl = paymentResponse.paymentUrl;
            }

            return {membership, paymentUrl, status: true};
        }catch (e:any) {
            console.log(e)
            return this.formatErrors([GlobalError.EXCEPTION], e.message)
        }
    }

    async initiateGsReminder(){
        const queue = WhatsAppReminderQueue.instance(this.context)
        const membership = await this.membershipsExpiringSoon()
        await queue.execute(membership)
    }

    async sendMessage(input: GsMessageInput) {
        try {
            const { gym } = input;
            const customer = {
                firstName: input.customer?.firstName || 'Robot',
                phoneCode: input.customer?.phoneCode || gym.phoneCode,
                phoneNumber: input.customer?.phoneNumber || gym.phoneNumber,
            };
            const endDate = input.endDate ? moment(input.endDate).format('MMM DD, YYYY') : 'xx-xx-xxxx';
            const data = qs.stringify({
                channel: 'whatsapp',
                source: gym.gsSourceNo,
                destination: customer.phoneCode + customer.phoneNumber,
                'src.name': gym.gsSourceName,
                template: JSON.stringify({
                    id: gym.gsTemplate,
                    params: [customer.firstName, endDate],
                }),
            });

            return await new Promise((res, rej) => {
                axios.post(GUPSHUP_API_URL + '/template/msg', data, {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        apikey: gym.gsApiKey,
                        'Cache-Control': 'no-cache',
                    },
                }).then(response => {
                    console.log('messageId:', response.data.messageId);
                    res(true);
                }).catch(error => {
                    console.error('Message failed:', error.response?.data || error.message);
                    rej(false);
                });
            });

        } catch (e) {
            console.error('Unhandled error in sendMessage():', e);
            throw e;
        }
    }


}