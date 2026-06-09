import BaseModel from "../baseModel";
import {createLoaders} from './loaders';
import {paymentSchemes} from '../payment-method/enum';
import {DateSorting, InvoiceType, PaymentError} from './enum';
import {BillingTotalInterface, PaymentFilters, PaymentPayload} from './interfaces';
import {isEmpty,first} from 'lodash';
import {OrderType, PaymentProvider, PaymentStatus} from "../root/enum";
import {cloneObject, generateInvoiceNo} from '../../shared/lib/util';
import {accessRulesByRoleHierarchy, getGymIdFromAdmin} from "../../shared/directives/DataRoleUtils";
import {Payment as PaymentEntity} from '../../database/entity/Payment';
import {PaymentMethod as PaymentMethodEntity} from '../../database/entity/PaymentMethod';
import moment from "moment";
import {Between, In} from "typeorm";
import {PaginatorOutput} from "../../interfaces";
import {DiscountOn, DiscountType} from "../discount/enum";
import {TaxMode} from "../../database/entity/root/enums";
import {Brand} from "../../database/entity/Brand";
import {Discount} from "../../database/entity/Discount";
import {DashboardStatsInput} from "../admin/interfaces";
import Money from "../../shared/lib/currency";

export default class Payment extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PaymentEntity), context);
        this.loaders = createLoaders(this);
    }

    async saveValidate({paymentMethod, payload}: any): Promise<any> {
        const res: any = {
            errors: [],
            errorMessage: null,
        };

        let {sourceId} = paymentMethod ? paymentMethod : {sourceId: ''};

        if (sourceId) {
            sourceId = sourceId.trim();
        }

        const sourceIdRequired =
            paymentMethod.paymentScheme === paymentSchemes.SAVED_CARD ||
            paymentMethod.paymentScheme === paymentSchemes.GOOGLE_PAY ||
            paymentMethod.paymentScheme === paymentSchemes.APPLE_PAY;

        const allowedPaymentMethods = [
            paymentSchemes.CASH,
            paymentSchemes.ONLINE_TRANSFER,
            paymentSchemes.CARD_OVER_COUNTER,
            paymentSchemes.FREE_TRIAL,
            paymentSchemes.SAVED_CARD,
            paymentSchemes.APPLE_PAY,
            paymentSchemes.GOOGLE_PAY,
        ];

        if (sourceIdRequired && !sourceId) {
            res.errorMessage = 'Source ID is required';
            res.errors.push(PaymentError.EXCEPTION);
        }

        if (allowedPaymentMethods.indexOf(paymentMethod.paymentScheme) === -1) {
            res.errorMessage = 'Invalid payment scheme';
            res.errors.push(PaymentError.EXCEPTION);
        }

        if (paymentMethod.paymentScheme === paymentSchemes.SAVED_CARD) {
            const gymId = payload.gymId || (await getGymIdFromAdmin(this.context))
            const gym = await this.context.gym.getById(gymId)
            if (!gym?.paymentProvider) {
                res.errorMessage = 'Payment provider not configured';
                res.errors.push(PaymentError.EXCEPTION);
            } else if (gym?.paymentProvider === PaymentProvider.TAP && !gym.tapSecretKey) {
                res.errorMessage = 'Tap keys are not configured.';
                res.errors.push(PaymentError.EXCEPTION);
            }
        }

        return res;
    }

    async payment(input: PaymentPayload): Promise<any> {
        let errorMessage2: any = null, paymentE;
        const errors2: any = [];
        try {

            const {errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            /**
             * Destruct all payment details
             * */
            const {orderId, customerId, orderType, orderTypeAction, subtotal, amount, joiningFee, discountedAmount, isSplitPayment, isInstallmentPayment} = input;
            const {totalTax, taxRate, currencyCode, currencySymbol, date, paymentMethod, discountDetails, pendingAmount} = input
            const {cocCardId, classV2, isRecurring, payload, chargeAmount, refundAmount, customerInitiated} = input

            const {paymentScheme} = paymentMethod ? paymentMethod : {paymentScheme: null};
            const paymentT = new PaymentEntity();
            let paymentUrl = null, paymentMethodE = null
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                paymentT.customerId = customerId;
                paymentT.orderId = orderId;
                paymentT.orderType = orderType;
                paymentT.orderTypeAction = orderTypeAction;
                paymentT.subtotal = subtotal;
                paymentT.amount = amount;
                paymentT.discountedAmount = discountedAmount || discountedAmount === 0 ? discountedAmount : undefined;
                paymentT.chargeAmount = chargeAmount || undefined;
                paymentT.pendingAmount = pendingAmount || 0;
                paymentT.totalTax = totalTax ? totalTax : 0;
                paymentT.taxRate = taxRate ? taxRate : 0;
                paymentT.currencyCode = currencyCode;
                paymentT.currencySymbol = currencySymbol;
                paymentT.isRecurring = isRecurring;
                paymentT.extraPayload = payload;
                paymentT.discountDetails = discountDetails;
                paymentT.gymId = payload.gymId || (await getGymIdFromAdmin(this.context));
                paymentT.invoiceNo = await generateInvoiceNo(paymentT.gymId, orderType);
                paymentT.createdById = this.context.adminId
                if (date) {
                    paymentT.invoiceDate = date;
                }
                if (this.context) {
                    paymentT.xAppSource = this.context.xAppSource;
                    paymentT.xAppVersion = this.context.xAppVersion;
                    paymentT.xAppOs = this.context.xAppOs;
                }

                /**
                 * Condition for cash, coc or free-trial
                 * */
                if ([paymentSchemes.CASH, paymentSchemes.CARD_OVER_COUNTER, paymentSchemes.FREE_TRIAL, paymentSchemes.ONLINE_TRANSFER].includes(paymentScheme)) {

                    /**
                     * Initialize payment status to success since amount paid is either physical or free-of-cost.
                     * */
                    if(amount<0){
                        paymentT.paymentStatus = PaymentStatus.REFUNDED;
                    }else{
                        paymentT.paymentStatus = PaymentStatus.SUCCESS;
                    }

                    /**
                     * Condition split and installment payment.
                     * */
                    paymentT.isSplitPayment = isSplitPayment
                    paymentT.isInstallmentPayment = isInstallmentPayment

                    if (isSplitPayment || isInstallmentPayment) {
                        const lastPayments: PaymentEntity[] = await this.repository.find({
                            where: {orderId: paymentT.orderId},
                            order: {createdAt: 'DESC'}
                        });
                        const lastPayment = lastPayments[0]
                        let lastSegment;
                        if (lastPayment) {
                            const invoiceSegments = lastPayment.invoiceNo?.split('-') ?? [];
                            if (invoiceSegments.length && (/^SP\d+$/.test(invoiceSegments[invoiceSegments.length - 1]) || /^PP\d+$/.test(invoiceSegments[invoiceSegments.length - 1]))) {
                                let last;
                                if (isInstallmentPayment) {
                                    last = invoiceSegments[invoiceSegments.length - 1]?.replace("PP", '') ?? ''
                                } else {
                                    last = invoiceSegments[invoiceSegments.length - 1]?.replace("SP", '') ?? ''
                                }

                                if (/^\d+$/.test(last)) { // is valid number
                                    last = `${Number(last) + 1}`;
                                    if (isInstallmentPayment) {
                                        last = last.length === 1 ? `PP0${last}` : `PP${last}`;
                                    } else {
                                        last = last.length === 1 ? `SP0${last}` : `SP${last}`;
                                    }
                                    lastSegment = last
                                }
                            }

                            paymentT.discountDetails = lastPayment.discountDetails
                            paymentT.discountedAmount = lastPayment.discountedAmount
                            paymentT.invoiceDate = lastPayment.invoiceDate

                        }

                        let invoiceNo = ""
                        if (lastPayment) {
                            const segments = lastPayment.invoiceNo?.split("-") ?? [];
                            segments.pop();
                            invoiceNo = segments.join("-");
                        } else {
                            invoiceNo = paymentT.invoiceNo
                        }

                        if (isInstallmentPayment) {
                            paymentT.invoiceNo = invoiceNo + (lastSegment ? `-${lastSegment}` : '-PP01');
                        } else {
                            paymentT.invoiceNo = invoiceNo + (lastSegment ? `-${lastSegment}` : '-SP01');
                        }

                    }


                    // Allwo up to two trials for different codes adding one car!
                    let paymentE = null;
                    /**
                     * Create an active payment record.
                     * */
                    try {
                        paymentE = await transactionalEntityManager.save(paymentT);
                    } catch (error) {
                        console.log('Issue wile saving payment, retrial with new Unique code !', error);
                        paymentE = await transactionalEntityManager.save(paymentT);
                    }

                    /**
                     * Save payment method.
                     * */
                    const paymentRawResponse = JSON.stringify(paymentMethod);
                    paymentMethodE = await this.savePaymentMethod(transactionalEntityManager, paymentE, {
                        provider: paymentSchemes,
                        paymentMethod,
                        cocCardId,
                        paymentRawResponse,
                    });
                    paymentE.classV2 = !!classV2;
                    paymentE.joiningFee = joiningFee;
                }
                /**
                 * Card payments.
                 * */
                else {
                    /**
                     * Get payment provider utilized by gym along with customer token.
                     * */
                    let customerCardTokenSnapshot;
                    const {paymentProvider, customerCardToken} = await this.context.paymentService.detectPaymentProvider({
                        paymentMethod,
                        customerId,
                    });

                    if (customerCardToken) {
                        customerCardTokenSnapshot = cloneObject(customerCardToken);
                        delete customerCardTokenSnapshot.providerRaw;
                    }

                    /**
                     * Initialize to pending, this will later be updated via callback based on payment capture status.
                     * */
                    let paymentStatus = PaymentStatus.PENDING;
                    let paymentRawResponse = `{}`;
                    paymentT.paymentStatus = paymentStatus;

                    /**
                     * Create a pending payment record (will be updated via callback instantly after payment capture).
                     * */
                    try {
                        paymentE = await transactionalEntityManager.save(paymentT);
                    } catch (error) {
                        console.log('Issue while saving payment, retrial with new Unique code !', error);
                        paymentE = await transactionalEntityManager.save(paymentT);
                    }

                    /**
                     * Handle and process payments via payment gateway.
                     * */
                    const psResponse = await this.context.paymentService.pay({
                        currencyCode: currencyCode,
                        amount: chargeAmount ? Number(chargeAmount) : Number(amount),
                        paymentMethod,
                        referenceOrderId: paymentE.id,
                        orderType: OrderType.PAYMENT,
                        orderType2: orderType,
                        orderTypeAction,
                        customerId,
                        isRecurring,
                        gymId: paymentT.gymId,
                        customerInitiated, orderId
                    });
                    paymentRawResponse = JSON.stringify(psResponse);
                    let pgStatus = psResponse && psResponse.rawResponse ? psResponse.rawResponse.status : '';
                    let pgMessage = psResponse && psResponse.rawResponse ? psResponse.rawResponse.response_summary : '';

                    /**
                     * Initialize payment status/url for 3DS verification received from gateway.
                     * */
                    if (psResponse.error || (!psResponse.paymentUrl && !psResponse.approved)) {
                        paymentStatus = PaymentStatus.FAILURE;
                        errorMessage2 = psResponse.error ? psResponse.error : '' + pgMessage ? pgMessage : '';
                        pgMessage = errorMessage2;
                        errors2.push(PaymentError.EXCEPTION);
                    } else if (psResponse.approved) {
                        paymentStatus = PaymentStatus.SUCCESS;
                    } else if (psResponse.paymentUrl) {
                        paymentUrl = psResponse.paymentUrl;
                    }

                    /**
                     * Update payment status and message received from gateway
                     * */
                    paymentE.paymentStatus = paymentStatus;
                    paymentE.pgStatus = pgStatus;
                    paymentE.pgMessage = pgMessage;
                    await transactionalEntityManager.save(paymentE);

                    /**
                     * Save payment method.
                     * */
                    paymentMethodE = await this.savePaymentMethod(transactionalEntityManager, paymentE, {
                        provider: paymentProvider,
                        paymentMethod,
                        customerCardTokenSnapshot,
                    });

                    paymentE.classV2 = !!classV2;
                    paymentE.joiningFee = joiningFee;
                }
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log('transaction.error: ', transaction.error);
                return {errors: [PaymentError.TRANSACTION_EXCEPTION], errorMessage: transaction.error};
            }
            return {payment: paymentT, paymentUrl, paymentMethod:paymentMethodE, errors: errors2, errorMessage: errorMessage2};
        } catch (error:any) {
            console.log('error: ', error);
            return {errors: [PaymentError.EXCEPTION], errorMessage: error?.message};
        }
    }

    async savePaymentMethod(
        transactionalEntityManager: any,
        payment: any,
        { provider, paymentMethod, customerCardTokenSnapshot, cocCardId }: any
    ): Promise<PaymentMethodEntity> {
        const method = new PaymentMethodEntity();
        method.orderType = payment.orderType;
        method.orderReferenceId = payment.id;
        method.paymentScheme = paymentMethod.paymentScheme;
        method.provider = provider;
        method.cocCardId = cocCardId;
        method.paymentMethod = paymentMethod;
        method.customerCardTokenSnapshot = customerCardTokenSnapshot;

        await transactionalEntityManager.save(method);
        return method;
    }

    async payments(paging: any, params:PaymentFilters) {
        try{
            const { gymIds, sort } = params
            let query = this.repository.createQueryBuilder('p')
                .innerJoinAndSelect('p.customer', 'c')
                .leftJoinAndSelect('p.createdBy', 'createdBy')
                .where('p.gym_id IN(:...gymIds) ', { gymIds })

            query = this.addFilterParams(query,params)
            query.orderBy('p.createdAt', sort || DateSorting.DESC)
            const data:PaginatorOutput = await this.paginator(query, paging)

            let paymentIds = [], membershipIds = [], orderGymClassIds = [], orderPosIds = [], orderPrivateCoachIds = []
            for (const payment of data.list) {
                paymentIds.push(payment.id)
                switch (payment.orderType) {
                    case OrderType.MEMBERSHIP:
                    case OrderType.MEMBERSHIP_FREEZE:
                        membershipIds.push(payment.orderId)
                        break
                    case OrderType.GYM_CLASS:
                        orderGymClassIds.push(payment.orderId)
                        break
                    case OrderType.POS:
                        orderPosIds.push(payment.orderId)
                        break
                    case OrderType.PRIVATE_COACH:
                        orderPrivateCoachIds.push(payment.orderId)
                        break
                }
            }

            const memberships = await this.context.membership.repository.find({
                where: { id: In(membershipIds) }
            })
            const orderGymClass = await this.context.orderGymClass.repository.find({
                where: { id: In(orderGymClassIds) }
            })
            const orderPos = await this.context.posOrder.repository.find({
                relations: ['items'],
                where: { id: In(orderPosIds) }
            })
            const orderPrivateCoach = await this.context.orderPrivateCoach.repository.find({
                relations: ['sessionContract'],
                where: { id: In(orderPrivateCoachIds) }
            })
            const paymentMethods = await this.context.paymentMethod.repository.find({
                where: {orderReferenceId: In(paymentIds)}
            })

            for (let i = 0; i < data.list.length; i++) {
                const payment:PaymentEntity = data.list[i]
                data.list[i].paymentMethod = paymentMethods.find((e:any) => e.orderReferenceId === payment.id)
                switch (payment.orderType) {
                    case OrderType.MEMBERSHIP:
                    case OrderType.MEMBERSHIP_FREEZE:
                        data.list[i].membership = memberships.find((e:any) => e.id === payment.orderId)
                        break
                    case OrderType.GYM_CLASS:
                        data.list[i].orderGymClass = orderGymClass.find((e:any) => e.id === payment.orderId)
                        break
                    case OrderType.POS:
                        data.list[i].orderPOS = orderPos.find((e:any) => e.id === payment.orderId)
                        break
                    case OrderType.PRIVATE_COACH:
                        data.list[i].orderPrivateCoach = orderPrivateCoach.find((e:any) => e.id === payment.orderId)
                        break
                }
            }
            return data
        }catch(err){
            console.log('Err: ', err);
            throw err
        }
    }

    addFilterParams(query:any, params:PaymentFilters){
        const { customerId, startDate, endDate, discount, invoiceType, orderTypes, invoiceNo } = params
        if(invoiceNo){
            query.andWhere('p.invoice_no = :invoiceNo ', { invoiceNo })
        }
        if(customerId){
            query.andWhere('p.customer_id = :customerId ', { customerId })
        }
        if(startDate){
            query.andWhere(`p.created_at >= :startDate`,{startDate:moment(startDate).toDate()})
        }
        if(endDate){
            query.andWhere(`p.created_at <= :endDate`,{endDate:moment(endDate).toDate()})
        }

        if(discount) {
            query.andWhere('p.discounted_amount > 0')
        }else if(discount === false){
            query.andWhere('p.discounted_amount = 0')
        }

        if(invoiceType === InvoiceType.CHARGE){
            query.andWhere('p.payment_status = :paymentStatus', { paymentStatus:PaymentStatus.SUCCESS })
        }else if(invoiceType === InvoiceType.REFUND) {
            query.andWhere('p.payment_status = :paymentStatus', { paymentStatus:PaymentStatus.REFUNDED })
        }

        if(!isEmpty(orderTypes)){
            query.andWhere('p.order_type IN (:...orderTypes)', {orderTypes})
        }
        return query
    }

    async validateBilling(input:BillingTotalInterface){
        const errors:any = [], data:any =  {}
        let errorMessage = ''
        const {orderType, sessionContractId, scheduleId, scheduleGroupId, paymentPlanId, membershipId, membershipPlanId, customerId, bookedFor, bookedTill, includeJoiningFee, customAmount} = input
        data.customer = await this.context.customer.repository.findOne({
            relations: ['gym'],
            where: {id: customerId}
        });
        if(!data.customer){
            errors.push(PaymentError.EXCEPTION)
            errorMessage = 'Customer not found'
            return {errors, errorMessage}
        }
        switch (orderType) {
            case OrderType.PRIVATE_COACH:
                if(!sessionContractId){
                    errors.push(PaymentError.MISSING_PARAMS)
                    errorMessage = 'Contract is required.'
                    return {errors, errorMessage}
                }
                data.sessionContract = await this.context.sessionContract.repository.findOne({
                    relations: ['service'],
                    where: {id: sessionContractId}
                });
                if(!data.sessionContract){
                    errors.push(PaymentError.NOT_EXISTS)
                    errorMessage = 'Contract not found'
                    return {errors, errorMessage}
                }
                if (!(await accessRulesByRoleHierarchy(this.context, {brandId: data.sessionContract.service.brandId}))) {
                    errors.push(PaymentError.NOT_EXISTS)
                    errorMessage = 'Permission denied'
                    return {errors, errorMessage}
                }

                data.brandId = data.sessionContract.service.brandId
                data.discountOn = DiscountOn.PRIVATE_COACH
                data.discountOnId = data.sessionContract.service.id
                data.subtotal = data.sessionContract.totalCost
                data.qty = 1
                break
            case OrderType.GYM_CLASS:
                if(!scheduleGroupId){
                    errors.push(PaymentError.MISSING_PARAMS)
                    errorMessage = 'Class schedule group is required.'
                    return {errors, errorMessage}
                }
                data.gcsg = await this.context.gymClassScheduleGroup.repository.findOne({
                    relations: ['gymClass'],
                    where: {id: scheduleGroupId}
                });
                if(!data.gcsg){
                    errors.push(PaymentError.NOT_EXISTS)
                    errorMessage = 'Class schedule group was not found.'
                    return {errors, errorMessage}
                }
                data.brandId = data.gcsg.gymClass.brandId
                data.discountOn = DiscountOn.GYM_CLASS
                data.discountOnId = data.gcsg.gymClass.id
                const membership = await this.context.membership.getAnyActiveMembership(customerId)
                const {unitPrice, qty} = await this.context.buyAGymClass.getAmountBasedOnMembership({
                    scheduleGroupId,
                    scheduleId,
                    customerId,
                    bookedFor,
                    bookedTill: (bookedTill === bookedFor || !bookedTill) ? null : bookedTill,
                    dropInClientPrice: data.gcsg.dropInClientPrice,
                    gymMemberClientPrice: data.gcsg.gymMemberClientPrice,
                    membership
                })
                data.subtotal = unitPrice
                data.qty = qty
                break
            case OrderType.MEMBERSHIP:
                if(!paymentPlanId || !membershipPlanId){
                    errors.push(PaymentError.MISSING_PARAMS)
                    errorMessage = 'Payment/Membership plan is required.'
                    return {errors, errorMessage}
                }
                data.paymentPlan = await this.context.paymentPlan.repository.findOne({
                    where: {id: paymentPlanId}
                });
                data.membershipPlan = await this.context.membershipPlan.repository.findOne({
                    relations: ['group'],
                    where: {id: membershipPlanId}
                });
                data.membership = membershipId ? await this.context.membership.repository.findOneBy({id:membershipId}) : null
                if(!data.paymentPlan || !data.membershipPlan || (membershipId && !data.membership)){
                    errors.push(PaymentError.NOT_EXISTS)
                    errorMessage = 'Payment/Membership plan not found'
                    return {errors, errorMessage}
                }
                data.brandId = data.membershipPlan.group.brandId
                data.discountOn = DiscountOn.MEMBERSHIP
                data.discountOnId = data.paymentPlan.membershipPlanId
                data.qty = 1
                if(customAmount){
                    data.subtotal = Number(customAmount)
                    data.joiningFee = 0
                    data.subtotalExJoinFee = data.subtotal
                }else{
                    data.subtotal = includeJoiningFee ? (data.paymentPlan.price + data.paymentPlan.joiningFee) : data.paymentPlan.price
                    data.joiningFee = includeJoiningFee ? data.paymentPlan.joiningFee : 0
                    data.subtotalExJoinFee = data.paymentPlan.price
                }
                break
            case OrderType.MEMBERSHIP_RENEW:
                data.membership = await this.context.membership.repository.findOne({
                    relations: ['paymentPlan','membershipPlan','membershipPlan.group'],
                    where: {id: membershipId}
                })
                data.paymentPlan = data.membership.paymentPlan
                data.membershipPlan = data.membership.membershipPlan
                data.brandId = data.membershipPlan.group.brandId
                data.discountOn = DiscountOn.MEMBERSHIP
                data.discountOnId = data.paymentPlan.membershipPlanId
                data.joiningFee = 0
                data.qty = 1
                if(customAmount){
                    data.subtotal = Number(customAmount)
                    data.subtotalExJoinFee = data.subtotal
                }else{
                    data.subtotal = data.paymentPlan.price
                    data.subtotalExJoinFee = data.paymentPlan.price
                }
                break
        }
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: data.brandId}))) {
            errors.push(PaymentError.NOT_ALLOWED);
        }
        return {errors, errorMessage, data}
    }

    async billingTotal(input:BillingTotalInterface){
        const {errorMessage, errors, data} = await this.validateBilling(input);
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }
        const {customer, subtotal, sessionContract, qty, gcsg, paymentPlan, membership} = data
        const {customAmount} = input
        let {joiningFee, subtotalExJoinFee} = data
        const billing:any = {}
        let discount:Discount|null = null
        if(!customAmount){
            discount = await this.context.discount.getApplicableDiscount(data.discountOnId,data.discountOn)
        }
        const brand:Brand = await this.context.brand.repository.findOne({
            relations: ['country'],
            where: {id: data.brandId}
        })
        const taxMode = customer.gym.taxMode
        billing.currency = brand.country.currency?.symbol
        billing.subtotal = parseFloat(subtotal)
        billing.tax = {
            name: brand.country.taxName,
            rate: brand.country.taxRate,
        }
        if(taxMode === TaxMode.INCLUSIVE){
            const basePrice = billing.subtotal/(1+(brand.country.taxRate/100))
            billing.tax.amount = (billing.subtotal - basePrice)
            billing.subtotal = basePrice
        }else if (taxMode === TaxMode.EXCLUSIVE){
            billing.tax.amount = (brand.country.taxRate/100)*billing.subtotal
        } else {
            billing.tax.amount = 0
            billing.tax.rate = 0
        }

        billing.total = billing.subtotal + billing.tax.amount
        if(discount){
            const membership = await this.context.membership.getAnyActiveMembership(customer.id)
            if( (discount.forMembers && membership) || (discount.forNonMembers && !membership) ){
                billing.discount = {
                    discountType: discount.discountType,
                    percentage: discount.percentage,
                    fixedAmount: discount.fixedAmount,
                    isCapped: false,
                }
                if(discount.discountType === DiscountType.FIXED){
                    billing.discount.discountAmount = discount.fixedAmount
                }else if(discount.discountType === DiscountType.PERCENTAGE){
                    billing.discount.discountAmount = (discount.percentage/100)*billing.subtotal
                    billing.discount.isCapped = billing.discount.discountAmount > discount.maxLimit
                    billing.discount.discountAmount = billing.discount.isCapped ? discount.maxLimit : billing.discount.discountAmount
                }
                billing.discount.discountAmount = parseFloat(billing.discount.discountAmount.toFixed(2))
                const newSubtotal = billing.subtotal - billing.discount.discountAmount
                billing.tax.amount = taxMode === TaxMode.NO_TAXES ? 0 : (brand.country.taxRate/100)*newSubtotal
                billing.total = newSubtotal + billing.tax.amount
            }
        }

        billing.invoiceAmount = parseFloat((billing.total).toFixed(2))
        if(input.orderType === OrderType.PRIVATE_COACH){
            billing.pendingAmount = parseFloat(parseFloat(sessionContract.pendingAmount).toFixed(2))
            billing.amountPaid = billing.pendingAmount ? parseFloat((billing.total - billing.pendingAmount).toFixed(2)) : 0
            billing.total = parseFloat((billing.pendingAmount || billing.total).toFixed(2))
            billing.subtotal = parseFloat(billing.subtotal.toFixed(2))
            billing.tax.amount = parseFloat(billing.tax.amount.toFixed(2))
            billing.items = [{name: sessionContract.service.name, price: billing.subtotal, qty: qty, total:billing.subtotal}]
        } else if(input.orderType === OrderType.GYM_CLASS){
            billing.total = parseFloat((billing.total*qty).toFixed(2))
            billing.tax.amount = billing.tax.amount*qty
            if(discount){
                billing.discount.discountAmount = parseFloat((billing.discount.discountAmount*qty).toFixed(2))
            }
            billing.invoiceAmount = parseFloat((billing.total).toFixed(2))
            billing.amountPaid = billing.pendingAmount ? parseFloat((billing.total - billing.pendingAmount).toFixed(2)) : 0
            const unitSubtotal = parseFloat(billing.subtotal.toFixed(2))
            billing.subtotal = unitSubtotal*qty
            billing.tax.amount = parseFloat(billing.tax.amount.toFixed(2))
            billing.items = [{name: gcsg.gymClass.name, price: unitSubtotal, qty: qty, total:billing.subtotal}]
        } else if([OrderType.MEMBERSHIP,OrderType.MEMBERSHIP_RENEW].includes(input.orderType)){
            if(taxMode === TaxMode.INCLUSIVE){
                subtotalExJoinFee = subtotalExJoinFee/(1+(brand.country.taxRate/100))
                joiningFee = joiningFee/(1+(brand.country.taxRate/100))
            }
            billing.pendingAmount = membership?.pendingAmount ? Number(Number(membership.pendingAmount).toFixed(2)) : 0;
            billing.amountPaid = billing.pendingAmount ? parseFloat((billing.total - billing.pendingAmount).toFixed(2)) : 0
            billing.total = Number((billing.pendingAmount || billing.total).toFixed(2))
            billing.subtotal = parseFloat(billing.subtotal.toFixed(2))
            billing.tax.amount = parseFloat(billing.tax.amount.toFixed(2))
            billing.items = [{paymentPlanName: paymentPlan.name, price: Number(subtotalExJoinFee.toFixed(2)), joiningFee: Number(joiningFee.toFixed(2)), total:billing.subtotal}]
        }
        return this.successResponse(billing)
    }

    async totalRevenue(input:DashboardStatsInput): Promise<number|string>{
        const { start, end, gymId } = input
        const payments:PaymentEntity[] = await this.repository.findBy({
            gymId,
            createdAt: Between(start,end)
        })
        let amount:any = payments.reduce((sum, payment) => sum + Number(payment.amount), 0)
        if(payments.length){
            amount = Money.displayAmount(first(payments)!.currencySymbol,Math.round(amount));
        }
        return amount
    }

}