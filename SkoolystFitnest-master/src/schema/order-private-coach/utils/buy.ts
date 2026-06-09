import BaseModel from '../../baseModel';
import {v4 as uuidv4} from 'uuid';
import {
    OrderPrivateCoach,
    OrderPrivateCoach as OrderPrivateCoachEntity
} from '../../../database/entity/OrderPrivateCoach';
import {
    OrderPrivateCoachSession,
    OrderPrivateCoachSession as OrderPrivateCoachSessionEntity
} from '../../../database/entity/OrderPrivateCoachSession';
import {FindAndUpdateSessionContractInstructor, OrderPrivateCoachError} from '../enum';
import {createLoaders} from '../loaders';
import {cryptoRandomString, membershipActiveStatuses} from '../../../shared/lib/util';
import {filter, find, first, forEach, isEmpty, isNumber, map, sumBy, uniq, uniqBy} from 'lodash';
import Money from './../../../shared/lib/currency';
import moment from 'moment-timezone';
import {SessionContract} from '../../../database/entity/SessionContract';
import {accessRulesByRoleHierarchy} from '../../../shared/directives/DataRoleUtils';
import {Instructor} from '../../../database/entity/Instructor';
import {OrderPayment} from '../../../database/entity/OrderPayment';
import {createPayment} from '../../../shared/lib/paymentUtils';
import {Country} from '../../../database/entity/Country';
import {Service} from '../../../database/entity/Service';
import {OrderPaymentStatus, OrderType, PaymentStatus, PrivateCoachStatus} from "../../root/enum";
import {ServiceType, SessionContractStatus} from "../../service/enum";
import {PrivateCoachSessionStatus} from "../../instructor-session/enum";
import {In} from "typeorm";
import {Status} from "../../../database/entity/root/enums";
import {PaymentPayload} from "../../payment/interfaces";
import {PTSessionAttendStatus} from "../../attend-session/enum";

export default class BuyAPrivateCoach extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(OrderPrivateCoachEntity), context);
        this.loaders = createLoaders(this);
    }

    async generateShortCode() {
        const code = cryptoRandomString(8);
        const foundCode = await this.loaders.getByShortCode.load(code);
        if (isEmpty(foundCode)) {
            return code;
        }
        await this.generateShortCode();
        return code;
    }

    async invoiceComponents(instructors: any, currency: any, input: any, services: any) {
        const allInstructorSubtotal = sumBy(instructors, (i: any) => {
            const instructorInput = find(input, (ii: any) => (ii.instructorId = i.id));
            if (instructorInput) {
                const service = services ? find(services, (s) => (s.id = instructorInput.serviceId)) : null;
                if (service) {
                    return Number(service.totalCost ? Number(service.totalCost) : 0.0);
                }
            }

            // return Number(i.perSessionAmount) * Number(i.noOfSessions);
            return 0.0;
        });

        const subtotalMoney = new Money(
            allInstructorSubtotal,
            2, // currency.decimalPlace
            2, // currency.lowestDenomination
            currency.code
        );

        const subtotal = {
            value: subtotalMoney.toCurrencyValue(),
        };

        // For now, total is same as subtotal
        const total = subtotal;

        // For now, amount due is same as subtotal
        const amountDue = subtotal;

        return {amountDue, subtotal, total};
    }

    async payForSesssionContractFromAdminPlatformValidate(sessionContractId: any) {
        const errors = [];
        let errorMessage = null;

        const data: any = {
            sessionContract: await this.context.sessionContract.repository.findOneBy({id:sessionContractId}),
        };
        if (!data.sessionContract) {
            errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
        } else {
            data.instructor = await this.context.instructor.getById(data.sessionContract.instructorId);
            // if (
            //   (await accessRulesByRoleHierarchy(this.context.auth, {
            //     gymId: data.instructor.gymId,
            //     brandId: data.instructor.brandId,
            //   }/* , 'sessionContract:upsert', data.sessionContract.customerId */)) === false
            // ) {
            //   errorMessage = 'Can not pay';
            //   errors.push(OrderPrivateCoachError.NOT_ALLOWED);
            // }
        }

        return {errors, data, errorMessage};
    }

    async payForSesssionContractFromAdminPlatform({sessionContractId, message, paymentMethod, cocCardId, discountId, amount, payRemaining}: any) {
        const {data, errors, errorMessage} = await this.payForSesssionContractFromAdminPlatformValidate(
            sessionContractId
        );
        if (!isEmpty(errors)) {
            return this.formatErrors(errors, errorMessage);
        }
        const {sessionContract} = data;
        const {customerId, instructorId, serviceId} = sessionContract;

        const input: any = {
            instructors: [
                {
                    instructorId,
                    serviceId,
                    sessions: [],
                },
            ],
            amount,
            message,
            paymentMethod,
            cocCardId,
            payRemaining,
        };

        input.sessionContract = sessionContract;
        return await this.buy(input, {customerId, source: 'ADMIN', discountId});
    }

    async payPendingAmountFromAdminPlatform({sessionContractId, message, paymentMethod, cocCardId, amount, payRemaining}: any) {
        const orderPrivateCoach = await this.repository.findOneBy({
            sessionContractId,
            paymentStatus: PaymentStatus.PENDING_PAYMENT,
            justBooking: false
        });
        if (!orderPrivateCoach) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Order not found.")
        }
        if (!orderPrivateCoach.sessionContractId) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Order is not associated with any contract.")
        }
        if (orderPrivateCoach.status === PrivateCoachStatus.ACTIVE) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Order already paid.")
        }
        const sessionContract: SessionContract = await this.context.sessionContract.repository.findOneBy({id: orderPrivateCoach.sessionContractId});
        const {customerId, instructorId, serviceId} = sessionContract;
        if (!sessionContract) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Contract not found.")
        }
        if (sessionContract.totalCost != 0) {
            if (orderPrivateCoach.pendingAmount == 0) {
                return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"No pending amount for this Order")
            }
            if (payRemaining) {
                amount = orderPrivateCoach.pendingAmount
            }
            if (!amount) {
                return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Amount is required.")
            }
        }
        if (amount > orderPrivateCoach.pendingAmount) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Amount must be less than or equal to pending amount.")
        }
        if (!paymentMethod) {
            return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Payment Method is required.")
        }

        const input: any = {
            instructors: [
                {
                    instructorId,
                    serviceId,
                    sessions: [],
                },
            ],
            amount,
            message,
            paymentMethod,
            cocCardId
        };

        input.sessionContract = sessionContract;
        return await this.payForPendingContract(input, {
            orderPrivateCoach,
            customerId,
            source: 'ADMIN',
            isSplitPayment: true
        });
    }

    async payForPendingContract(
        // @ts-ignore
        {instructors: input, paymentMethod, cocCardId, message, sessionContract, batchNo, amount},
        // @ts-ignore
        {orderPrivateCoach, customerId, source, discountDetails, isSplitPayment = true}: {
            orderPrivateCoach: OrderPrivateCoachEntity,
            customerId: string,
            source: string,
            discountDetails?: {
                id: string,
                name: string,
                percentage: number,
                fixedAmount: number,
                maxLimit: number,
                forMembers: boolean,
                forNonMembers: boolean,
                externalId: string,
                posProductIds: string
            },
            isSplitPayment: boolean
        },
    ): Promise<any> {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input, customerId);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const {instructors, services, availableSessions} = data;
            const instructor = instructors[0];
            // Save order private coach in the db
            const country = await this.context.country.getById(instructor.countryId);

            const user = await this.context.customer.repository.findOne({where: {id: customerId}});
            if (!user) {
                return {
                    error: OrderPrivateCoachError.CUSTOMER_NOT_FOUND,
                    errors: [OrderPrivateCoachError.CUSTOMER_NOT_FOUND],
                    errorMessage: "Invalid Customer",
                }
            }
            if (!paymentMethod) {
                return {
                    error: OrderPrivateCoachError.INVALID_PAYMENT_METHOD,
                    errors: [OrderPrivateCoachError.INVALID_PAYMENT_METHOD],
                    errorMessage: "Payment Method is required.",
                }
            }
            if (!amount) {
                amount = 0;
            }

            if (!orderPrivateCoach) {
                return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER],"Order not found.")
            }
            if (orderPrivateCoach.status === PrivateCoachStatus.ACTIVE) {
                return this.formatErrors([OrderPrivateCoachError.ALREADY_PAID],"This Order is already paid.")
            }
            if (sessionContract.totalCost != 0) {
                if (orderPrivateCoach.pendingAmount == 0) {
                    return this.formatErrors([OrderPrivateCoachError.INVALID_ORDER], "No pending amount for this Order")
                }
            }
            if (amount > orderPrivateCoach.pendingAmount) {
                return this.formatErrors([OrderPrivateCoachError.INVALID_AMOUNT], "Amount must be less than or equal to pending amount.")
            }
            let paymentUrl: string | null = null;

            // save payment
            const orderPayment = new OrderPayment()
            orderPayment.status = OrderPaymentStatus.PENDING;
            orderPayment.amount = amount;
            orderPayment.discountedAmount = orderPrivateCoach.discountedAmount ?? 0;
            orderPayment.sessionContractId = sessionContract.id;
            orderPayment.orderId = orderPrivateCoach.id;
            orderPayment.currency = country.currency;
            orderPayment.date = new Date();
            await this.context.orderPayment.save(orderPayment)

            /**
             * Make payment
             * */
            const payload:PaymentPayload = {
                orderId:orderPrivateCoach.id,
                orderType: OrderType.PRIVATE_COACH,
                discountedAmount: orderPrivateCoach.discountedAmount ?? 0,
                pendingAmount: orderPrivateCoach.pendingAmount ? orderPrivateCoach.pendingAmount - amount : 0,
                totalTax: orderPrivateCoach.totalTax ?? 0,
                taxRate: orderPrivateCoach.taxRate ?? 0,
                currencyCode: country.currency.code,
                currencySymbol: country.currency.symbol,
                subtotal: orderPrivateCoach.subtotal,
                amount,
                paymentMethod,
                cocCardId,
                customerId,
                isSplitPayment,
                payload: {
                    gymId: user.gymId,
                    countryId: country.id,
                    operationName: "Purchase private training",
                    orderTitle: "Private coach",
                    orderDescription: null,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
                discountDetails
                // orderTypeAction: null, joiningFee: null, chargeAmount: null, refundAmount: null, totalTax: null, taxRate: null, date: null, classV2: null, isRecurring: null, isInstallmentPayment: null, membershipPaymentId: null,
            }

            const psResponse: any = await createPayment(this.context,payload);

            if (psResponse.errors && Array.isArray(psResponse.errors) && psResponse.errors.length > 0) {
                orderPrivateCoach.paymentStatus = PaymentStatus.FAILURE;
                orderPrivateCoach.message = psResponse.errorMessage;
                await this.connection.manager.save(orderPrivateCoach)

                orderPayment.status = OrderPaymentStatus.FAILURE;
                return {
                    status: false,
                    orderPrivateCoach,
                    paymentUrl: null,
                    error: psResponse.errors[0],
                    errors: psResponse.errors,
                    errorMessage: psResponse.errorMessage
                };
            }

            if (psResponse.approved) {
                orderPrivateCoach.pendingAmount -= amount;
                orderPrivateCoach.paymentStatus = orderPrivateCoach.pendingAmount > 0 ? PaymentStatus.PENDING_PAYMENT : PaymentStatus.SUCCESS;
                orderPrivateCoach.status = orderPrivateCoach.pendingAmount > 0 ? PrivateCoachStatus.INACTIVE : PrivateCoachStatus.ACTIVE;
                await this.connection.manager.save(orderPrivateCoach)

                sessionContract.pendingAmount = orderPrivateCoach.pendingAmount
                await this.connection.manager.save(sessionContract)

                orderPayment.status = OrderPaymentStatus.SUCCESS;
                orderPayment.paymentId = psResponse.payment.id;

                //TODO: handle payment method
                // orderPayment.paymentMethodId = psResponse.payment.paymentMethod?.id;

                await this.context.orderPayment.save(orderPayment)
            } else if (psResponse.paymentUrl) {
                paymentUrl = psResponse.paymentUrl;
            }

            /**
             * Publish kafka event for split payment
             */
            if (isSplitPayment) {
                // this.context.kafkaProducer.publish(PublishToTopics.SplitPaymentForAPrivateCoach, {
                //   ownerId: customerId,
                //   gymId: instructor.gymId,
                //   salesBy: sessionContract.createdById || null,
                //   serviceContractDetails: {
                //     serviceId: sessionContract.serviceId,
                //     instructorId: sessionContract.instructorId,
                //     sessionDuration: sessionContract.totalSessions,
                //     startDate: sessionContract.startDate,
                //     endDate: sessionContract.endDate,
                //     paidAmount: amount,
                //     pendingAmount: orderPrivateCoach.pendingAmount,
                //     totalCost: Number(sessionContract.totalCost),
                //     discountedAmount: orderPrivateCoach.discount ?? undefined,
                //     discountDetails: discountDetails ?? undefined,
                //     currencyCode: country.currency.code,
                //   },
                // });
            }

            if (orderPrivateCoach.status === PrivateCoachStatus.ACTIVE) {
                await this.markPtSessionPaid(orderPrivateCoach);

                /**
                 * Record contract commission
                 * */
                const instructorCommission = await this.context.instructorCommission.repository.findOneBy({instructorId:instructor.id, serviceId:sessionContract.serviceId, orderType: OrderType.PRIVATE_COACH})
                if(!isEmpty(instructorCommission)){
                    await this.context.commission.saveContractCommission({instructorId:instructorCommission.instructorId, serviceId:instructorCommission.serviceId, customerId, paymentId:orderPayment!.paymentId!, sessionContractId:sessionContract.id})
                }

                // this.context.kafkaProducer.publish(PublishToTopics.BuyAPrivateCoach, {
                //   ownerId: customerId,
                //   gymId: instructor.gymId,
                //   salesBy: sessionContract.createdById || null,
                //   serviceContractDetails: {
                //     serviceId: sessionContract.serviceId,
                //     instructorId: sessionContract.instructorId,
                //     sessionDuration: sessionContract.totalSessions,
                //     startDate: sessionContract.startDate,
                //     endDate: sessionContract.endDate,
                //     totalCost: Number(sessionContract.totalCost),
                //     discountedAmount: orderPrivateCoach.discount ?? undefined,
                //     discountDetails: discountDetails ?? undefined,
                //     currencyCode: country.currency.code,
                //   },
                // });
            }

            return {orderPrivateCoach, paymentUrl, status: true};

        } catch (error: any) {
            console.log(error);
            return {
                error: OrderPrivateCoachError.EXCEPTION,
                errors: [OrderPrivateCoachError.EXCEPTION],
                errorMessage: error.message,
            };
        }
    }

    async buy(
        {instructors: input, paymentMethod, cocCardId, message, sessionContract, batchNo, amount, payRemaining}: any,
        {customerId, source, discountId}: any
    ): Promise<any> {
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input, customerId);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const user = await this.context.customer.repository.findOne({where: {id: customerId}});
            if (!user) {
                return {
                    error: OrderPrivateCoachError.CUSTOMER_NOT_FOUND,
                    errors: [OrderPrivateCoachError.CUSTOMER_NOT_FOUND],
                    errorMessage: "Invalid Customer",
                }
            }

            const {instructors, services, availableSessions} = data;
            const instructor = instructors[0];

            // Save order private coach in the db
            const country = await this.context.country.getById(instructor.countryId);
            let discountDetails = null;
            if (discountId) {
                discountDetails = await this.context.discount.getById(discountId)
                const membership = await this.context.membership.repository.findOneBy({
                    customerId,
                    status: In(membershipActiveStatuses())
                })
                const isMember = !!membership
                if (discountDetails.forMembers && !discountDetails.forNonMembers && !isMember) {
                    errors.push(OrderPrivateCoachError.DISCOUNT_FOR_MEMBERS_ONLY);
                    return this.formatErrors(errors, 'Given Discount is available only for members');
                }
            }

            const prevOrder: OrderPrivateCoach[] = await this.getAllByField("sessionContractId", sessionContract.id)
            // if(prevOrder.find((o: OrderPrivateCoachEntity) => o.paymentStatus === PaymentStatus.PENDING_PAYMENT && o.status === PrivateCoachStatus.INACTIVE)){
            //   return this.formatErrors(errors, "This Contract already has pending payment!.");
            // }
            if (prevOrder.length && prevOrder[0].paymentStatus === PaymentStatus.PENDING_PAYMENT) {
                return this.formatErrors([OrderPrivateCoachError.EXCEPTION], "This contract has a pending payment.");
            }
            if (sessionContract.isPurchased || sessionContract.isPaid) {
                return this.formatErrors([OrderPrivateCoachError.ALREADY_PAID], "Contract is already paid.");
            }

            const orderPrivateCoach = await this.createOrderPrivateCoach(customerId, instructors, input, services, amount, country, source, sessionContract, message, batchNo, discountDetails);
            if (!orderPrivateCoach) {
                return this.formatErrors(errors, "Error in creating order!.");
            }

            //TODO: Mobile should use Admin cycle
            // if (source === 'MOBILE') {
            //   sessionContract = await this.createSessionContract(customerId, services, source, input, message);
            // }
            input.sessions = availableSessions

            if (payRemaining) {
                amount = orderPrivateCoach.pendingAmount;
            }
            amount = amount ?? orderPrivateCoach.pendingAmount

            if (orderPrivateCoach.pendingAmount < amount) {
                return this.formatErrors([OrderPrivateCoachError.INVALID_AMOUNT], "Amount must be less than or equal to pending amount.")
            }
            const isSplitPayment = amount < orderPrivateCoach.pendingAmount;
            await this.saveSessions(orderPrivateCoach, input, country, services, availableSessions, sessionContract);

            sessionContract.isPurchased = true;
            await sessionContract.save()

            const result = await this.payForPendingContract({
                instructors: input, paymentMethod, cocCardId, message, sessionContract, batchNo, amount
            }, {orderPrivateCoach, customerId, source: 'ADMIN', discountDetails, isSplitPayment});

            if (result.error) {
                return result;
            }

            return {
                status:true,
                orderPrivateCoach: result.orderPrivateCoach,
                paymentUrl: result.paymentUrl,
            };
        } catch (error: any) {
            console.log(error);
            return this.formatErrors([OrderPrivateCoachError.EXCEPTION], error.message)
        }
    }

    async createOrderPrivateCoach(
        customerId: string,
        instructors: Array<Instructor>,
        input: {
            instructorId: string
            serviceId: string,
            sessions: [],
            xAppSource?: string,
            xAppVersion?: string,
            xAppOs?: string
        }, services: Array<Service>, amount:number, country: Country, source: string, sessionContract: SessionContract, message: string, batchNo?: string, discountDetails: any = null)
        : Promise<OrderPrivateCoachEntity | null> {
        if (!sessionContract) {
            return null
        }
        const {currency} = country;
        const billing = await this.context.payment.billingTotal({orderType:OrderType.PRIVATE_COACH, customerId, sessionContractId: sessionContract.id})
        //let {subtotal, total} = await this.invoiceComponents(instructors, currency, input, services);
        let {subtotal, total, tax, discount} = billing.data
        let discountedPrice;
        if (discountDetails) {
            if (discountDetails.percentage) {
                discountedPrice = parseFloat(total.value) * (discountDetails.percentage / 100);
                if (discountDetails.maxLimit && discountedPrice > discountDetails.maxLimit) {
                    discountedPrice = discountDetails.maxLimit;
                }
            } else {
                discountedPrice =  discountDetails.fixedAmount
            }
            total.value = (parseFloat(total.value) - discountedPrice) || 0;
        }
        let orderPrivateCoach = new OrderPrivateCoachEntity();
        orderPrivateCoach.name = first(services)!.name
        orderPrivateCoach.shortCode = await this.generateShortCode()
        orderPrivateCoach.customerId = customerId;
        orderPrivateCoach.taxRate = tax.rate;
        orderPrivateCoach.totalTax = tax.amount;

        // orderPrivateCoach.subtotal = subtotal.value;
        // orderPrivateCoach.total = total.value;
        // orderPrivateCoach.pendingAmount = total.value;

        orderPrivateCoach.subtotal = subtotal;
        orderPrivateCoach.total = total;
        orderPrivateCoach.pendingAmount = total;

        orderPrivateCoach.discountedAmount = discount?.discountAmount || 0;
        orderPrivateCoach.sessionContractId = sessionContract.id;
        orderPrivateCoach.status = PrivateCoachStatus.INACTIVE;
        orderPrivateCoach.paymentStatus = PaymentStatus.PENDING;
        orderPrivateCoach.countryId = country.id;
        orderPrivateCoach.brandId = first(services)!.brand.id;
        orderPrivateCoach.message = message;
        orderPrivateCoach.source = source;
        orderPrivateCoach.batchNo = batchNo;
        orderPrivateCoach.xAppSource = input.xAppSource;
        orderPrivateCoach.xAppVersion = input.xAppVersion;
        orderPrivateCoach.xAppOs = input.xAppOs;

        orderPrivateCoach = await this.connection.manager.save(orderPrivateCoach);
        return orderPrivateCoach
    }

    async saveValidate(input: any, customerId: string) {
        const errors = [];
        let errorMessage = null;

        const isValidData = uniqBy(input, (n: any) => [n.instructorId, n.serviceId].join());

        const serviceIds = uniq(map(input, (i) => i.serviceId));

        const services = await this.context.service.repository.find({
            relations: ['brand'],
            where: { id: In(serviceIds) }
        });

        const params:any = first(input)
        const instructorCommission = await this.context.instructorCommission.repository.findOneBy({instructorId:params.instructorId, serviceId:params.serviceId, orderType: OrderType.PRIVATE_COACH})
        if(!isEmpty(instructorCommission)){
            const icValidate = await this.context.commission.validatePTCommission({instructorId:params.instructorId, serviceId:params.serviceId, customerId })
            if(icValidate.errors.length){
                errors.push(first(icValidate.errors));
                errorMessage = icValidate.errorMessage
            }
        }

        if (!customerId) {
            errors.push(OrderPrivateCoachError.NOT_AUTHORIZED);
        }

        if (input.length !== isValidData.length) {
            errors.push(OrderPrivateCoachError.INVALID_FIELD_DATA);
        }
        let instructors = await Promise.all(
            map(input, (n: any) => {
                return this.context.instructor.getById(n.instructorId);
            })
        );

        if (find(instructors, (i: any) => !i)) {
            errors.push(OrderPrivateCoachError.INVALID_INSTRUCTOR_ID);
        } else {
            const notActive = find(instructors, (i: any) => i.status !== Status.ACTIVE);
            // const notAPrivateCoach = find(instructors, (i: any) => i.privateCoach !== true);

            if (notActive) {
                errors.push(OrderPrivateCoachError.INSTRUCTOR_NOT_ACTIVE);
                errorMessage = 'Instructor is not active!';
            }

            // if (notAPrivateCoach) {
            //   errors.push(OrderPrivateCoachError.NOT_A_PRIVATE_COACH);
            //   errorMessage = 'Instructor is not providing private coaching!';
            // }

            instructors = map(instructors, (i: any, index: number) => {
                return {...i, ...{noOfSessions: input[index].sessions.length}};
            });
        }

        const data = {
            serviceIds,
            instructors,
            services,
            availableSessions: [],
            instructorCommission
        };

        const countriesInvolved = uniqBy(instructors, 'countryId');

        if (Array.isArray(countriesInvolved) && countriesInvolved.length > 1) {
            errors.push(OrderPrivateCoachError.DIFFERENT_COUNTRY);
        }

        const gymsInvolved = uniqBy(instructors, 'gymId');

        if (Array.isArray(gymsInvolved) && gymsInvolved.length > 1) {
            errors.push(OrderPrivateCoachError.DIFFERENT_GYM);
        }

        let instructorSessions = [];
        for (let i = 0; i < input.length; i++) {
            const node = input[i];
            const uniqSessios = uniqBy(node.sessions, (n: any) => [n.forDate, n.openTime].join());
            if (uniqSessios.length !== node.sessions.length) {
                errors.push(OrderPrivateCoachError.INVALID_SESSION);
            }

            const dates = uniqBy(node.sessions, (ns: any) => {
                return moment(ns.forDate).format('YYYY-MM-DD');
            });
            if (dates && Array.isArray(dates) && dates.length > 0) {
                for (let x = 0; x < dates.length; x++) {
                    instructorSessions.push(
                        this.context.instructorSession.availableSessions(
                            node.instructorId,
                            dates[x].forDate,
                            instructors[0].countryId
                        )
                    );
                }
            }
        }
        instructorSessions = await Promise.all(instructorSessions);
        for (const sess of instructorSessions) {
            data.availableSessions = data.availableSessions.concat(sess);
        }
        for (let i = 0; i < input.length; i++) {
            const node = input[i];
            if (!data.availableSessions) {
                // errors.push(OrderPrivateCoachError.SESSION_NOT_AVAILABLE);
            }
            for (let j = 0; j < node?.sessions.length; j++) {
                const available = find(
                    data.availableSessions,
                    (as: any) =>
                        as.openTime === node?.sessions[j].openTime &&
                        as.forDate === moment(node?.sessions[j].forDate).format('YYYY-MM-DD')
                );
                if (available) {
                    continue;
                } else {
                    // errors.push(OrderPrivateCoachError.SESSION_NOT_AVAILABLE);
                }
            }
        }
        // errors.push(OrderPrivateCoachError.NOT_AUTHORIZED);
        return {errors, data, errorMessage};
    }

    async saveBookValidate(input: any, {customerId, source}: any) {
        const errors = [];
        let {instructorId, sessions, sessionContractId, memberIds} = input
        let errorMessage = null;
        let sessionContract = await this.context.sessionContract.repository.findOne({
            relations: ['service'],
            where:{id:sessionContractId}
        });
        sessionContract = (await this.context.sessionContract.countBookedSessions([sessionContract]))[0]
        if (sessionContract && !sessionContract.remainingSessions) {
            errors.push(OrderPrivateCoachError.EXCEPTION);
            errorMessage = "This contract has been completed."
        }
        instructorId = instructorId ? instructorId : sessionContract.instructorId;
        let instructor = await this.context.instructor.getById(instructorId);
        if (source === 'ADMIN') {
            if (!sessionContract) {
                errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
                errorMessage = "The session contract ID doesn't exist!";
                return {errors, errorMessage};
            } else if (!sessionContract.isPaid) {
                errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
                errorMessage = "The session contract isn't paid!";
                return {errors, errorMessage};
            } else if (sessionContract.status !== SessionContractStatus.ACTIVE.toString()) {
                errors.push(OrderPrivateCoachError.EXCEPTION);
                errorMessage = "The session contract isn't active!";
                return {errors, errorMessage};
            } else {
                customerId = sessionContract.customerId;
            }
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: instructor.gymId,
                    brandId: instructor.brandId,
                }))
            ) {
                errorMessage = 'Can not update';
                errors.push(OrderPrivateCoachError.NOT_ALLOWED);
            }
            if (sessionContract.service.serviceType === ServiceType.GROUP_SESSION) {
                if (isEmpty(memberIds)) {
                    errorMessage = 'Group members are required for group pt session.';
                    errors.push(OrderPrivateCoachError.EXCEPTION);
                }
                if (!isEmpty(memberIds)) {
                    const customerIds: string[] = uniq(memberIds)
                    const customers = await this.context.customer.repository.findBy({
                        id: In(customerIds),
                    })
                    if (isEmpty(customers) || Object.keys(customers).length !== customerIds.length) {
                        errors.push(OrderPrivateCoachError.CUSTOMER_NOT_FOUND);
                    } else if (Object.keys(customers).length > sessionContract.service.groupNumber) {
                        errors.push(OrderPrivateCoachError.GROUP_MEMBERS_LIMIT_EXCEEDED);
                    } else if (customerIds.includes(sessionContract.customerId)) {
                        errorMessage = 'Group members must not have session contract buyer.';
                        errors.push(OrderPrivateCoachError.INVALID_GROUP_NUMBER);
                    }
                }
            }
        }
        if (!customerId) {
            errors.push(OrderPrivateCoachError.NOT_AUTHORIZED);
            errorMessage = 'The Customer ID is not provided !';
            return {errors, errorMessage};
        }
        // if (!sessionContract.instructorId) {
        //     await this.findAndUpdateSessionContractInstructor({source, instructorId, sessionContractId})
        // }

        const activeSesssionContracts = await this.activeSesssionContracts(customerId, instructorId);

        if (!instructor) {
            errors.push(OrderPrivateCoachError.INVALID_INSTRUCTOR_ID);
            errorMessage = 'The Instructor ID is invalid !';
            return {errors, errorMessage};
        } else {
            const notActive = instructor.status !== Status.ACTIVE;
            // const notAPrivateCoach = find(instructors, (i: any) => i.privateCoach !== true);

            if (notActive) {
                errors.push(OrderPrivateCoachError.INSTRUCTOR_NOT_ACTIVE);
                errorMessage = 'Instructor is not active!';
                return {errors, errorMessage};
            }

            // if (notAPrivateCoach) {
            //   errors.push(OrderPrivateCoachError.NOT_A_PRIVATE_COACH);
            //   errorMessage = 'Instructor is not providing private coaching!';
            // }

            instructor.noOfSessions = sessions.length;

            // if (source === 'ADMIN') {
            //   if (sessionContract) {
            //     const activeSesssionContract = activeSesssionContracts.pendingContracts[sessionContractId];
            //     const leftBooking = activeSesssionContract.remaining;
            //     if (leftBooking <= 0) {
            //       errors.push(OrderPrivateCoachError.EXCEEDED_SLOT_LIMIT);
            //       errorMessage = 'The number of sessions exceeds the limit of left available bookings!';
            //       return { errors, errorMessage };
            //     }
            //   }
            // } else {
            //   const leftBooking = activeSesssionContracts.totals.remaining;
            //   if (instructor.noOfSessions > leftBooking) {
            //     errors.push(OrderPrivateCoachError.EXCEEDED_SLOT_LIMIT);
            //     errorMessage = 'The number of sessions exceeds the limit of left available bookings!';
            //     return { errors, errorMessage };
            //   }
            // }
        }

        const data = {
            instructor,
            sessionContract,
            activeSesssionContracts,
            availableSessions: [],
        };

        let instructorSessions = [];
        if (source !== 'ADMIN') {
            const uniqSessios = uniqBy(sessions, (n: any) => [n.forDate, n.openTime].join());
            if (uniqSessios.length !== sessions.length) {
                errors.push(OrderPrivateCoachError.INVALID_SESSION);
                errorMessage = 'A provided session is not valid!';
                return {errors, errorMessage};
            }
        }

        const dates = uniqBy(sessions, (ns: any) => {
            return moment(ns.forDate).format('YYYY-MM-DD');
        });
        if (dates && Array.isArray(dates) && dates.length > 0) {
            for (let x = 0; x < dates.length; x++) {
                instructorSessions.push(
                    this.context.instructorSession.availableSessions(instructorId, dates[x].forDate, instructor.countryId)
                );
            }
        }

        instructorSessions = await Promise.all(instructorSessions);

        data.availableSessions = [];

        for (const sess of instructorSessions) {
            data.availableSessions = data.availableSessions.concat(sess);
        }
        if (!data.availableSessions && source === 'MOBILE') {
            errors.push(OrderPrivateCoachError.SESSION_NOT_AVAILABLE);
            errorMessage = 'The session is not available!';
        }

        for (let j = 0; j < sessions.length; j++) {
            const available = find(
                data.availableSessions,
                (as: any) =>
                    as.openTime === sessions[j].openTime && as.forDate === moment(sessions[j].forDate).format('YYYY-MM-DD')
            );
            if (available) {
                continue;
            } else if (source === 'MOBILE') {
                errors.push(OrderPrivateCoachError.SESSION_NOT_AVAILABLE);
                errorMessage = 'The session is not available!';
            }
        }

        // errors.push(OrderPrivateCoachError.NOT_AUTHORIZED);
        return {errors, data, errorMessage};
    }

    activeSesssionContracts(customerId: string, instructorId: string) {
        return this.context.sessionContract.sesssionContractPlain(customerId, instructorId, {});
    }

    async updateABookingValidate({id, sessionContractId, instructorId, memberIds}: any, {source}: any) {
        const errors: any = [];
        let errorMessage = null;
        let orderPrivateCoachSession = await this.context.orderPrivateCoachSession.getById(id);
        let sessionContract = await this.context.sessionContract.repository.findOne({
            relations: ['service','customer'],
            where: {id: sessionContractId}
        });

        const data:any = { orderPrivateCoachSession, sessionContract }
        if (!data.orderPrivateCoachSession) {
            errors.push(OrderPrivateCoachError.INVALID_SESSION);
            return {errors, errorMessage};
        } else if (!sessionContract) {
            errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
            errorMessage = "The session contract ID doesn't exist!";
            return {errors, errorMessage};
        } else if (!sessionContract.isPaid) {
            errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
            errorMessage = "The session contract isn't paid!";
            return { errors, errorMessage };
        }else if (data.orderPrivateCoachSession.sessionContractId !== sessionContractId) {
            errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
            errorMessage = "Invalid session contract provided";
            return { errors, errorMessage };
        }

        data.instructor = await this.context.instructor.getById(instructorId);
        if (!data.instructor) {
            errors.push(OrderPrivateCoachError.INVALID_INSTRUCTOR_ID);
            errorMessage = 'The Instructor ID is invalid !';
            return {errors, errorMessage};
        }

        if(sessionContract.customer.gymId !== data.instructor.gymId){
            errors.push(OrderPrivateCoachError.SESSION_CONTRACT_ID_INVALID);
            errorMessage = "Instructor is not affiliated with the contract's gym.";
            return { errors, errorMessage };
        }

        data.activeSesssionContracts = await this.activeSesssionContracts(
            data.sessionContract.customerId,
            data.sessionContract.instructorId
        );

        if (!(await accessRulesByRoleHierarchy(this.context, {gymId: data.instructor.gymId}))) {
            errorMessage = 'Can not update';
            errors.push(OrderPrivateCoachError.NOT_ALLOWED);
        } else {
            const notActive = data.instructor.status !== Status.ACTIVE;

            if (notActive) {
                errors.push(OrderPrivateCoachError.INSTRUCTOR_NOT_ACTIVE);
                errorMessage = 'Instructor is not active!';
                return {errors, errorMessage};
            }

            data.instructor.noOfSessions = 1;

            /**
            * Below conditions blocks update if available bookings left are 0.
            * */
            // if (sessionContract) {
            //     data.activeSesssionContract = data.activeSesssionContracts.pendingContracts[sessionContractId];
            //     const leftBooking = data.activeSesssionContract.remaining;
            //     if (data.instructor.noOfSessions > leftBooking) {
            //         errors.push(OrderPrivateCoachError.EXCEEDED_SLOT_LIMIT);
            //         errorMessage = 'The number of sessions exceeds the limit of left available bookings!';
            //         return {errors, errorMessage};
            //     }
            // }
        }

        if (isEmpty(errors) && sessionContract.service.serviceType === ServiceType.GROUP_SESSION) {
            if (isEmpty(memberIds)) {
                errorMessage = 'Group members are required for group pt session.';
                errors.push(OrderPrivateCoachError.EXCEPTION);
            }
            if (!isEmpty(memberIds)) {
                const customerIds: string[] = uniq(memberIds)
                const customers = await this.context.customer.repository.findBy({
                    id: In(customerIds),
                })
                if (isEmpty(customers) || Object.keys(customers).length !== customerIds.length) {
                    errors.push(OrderPrivateCoachError.CUSTOMER_NOT_FOUND);
                } else if (customerIds.includes(sessionContract.customerId)) {
                    errorMessage = 'Group members must not have session contract buyer.';
                    errors.push(OrderPrivateCoachError.INVALID_GROUP_NUMBER);
                }
            }
        }

        return {errors, data, errorMessage};
    }

    async updateABooking(input: any, {source}: any): Promise<any> {
        let errorMessage = null;
        try {
            const {data, errors, errorMessage} = await this.updateABookingValidate(input, {source});
            if (!isEmpty(errors) || !data) {
                return this.formatErrors(errors, errorMessage);
            }

            let openDuration = 0;
            const openDatetime = moment(moment(input.forDate).format('YYYY-MM-DD') + ' ' + input.openTime);
            const closeDatetime = moment(moment(input.forDate).format('YYYY-MM-DD') + ' ' + input.closeTime);
            const duration = moment.duration(closeDatetime.diff(openDatetime));
            const mins = duration.asMinutes();
            if (mins && isNumber(mins)) {
                openDuration = Number(mins);
            }
            const {orderPrivateCoachSession, sessionContract} = data;

            let orderPrivateCoach = await this.context.orderPrivateCoach.getById(
                orderPrivateCoachSession.orderPrivateCoachId
            );

            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                orderPrivateCoachSession.name = sessionContract.service.name;
                orderPrivateCoachSession.sessionDate = input.forDate;
                orderPrivateCoachSession.openTime = input.openTime;
                orderPrivateCoachSession.openDuration = openDuration;
                orderPrivateCoachSession.sessionContractId = input.sessionContractId;
                orderPrivateCoachSession.gymStudioId = input.gymStudioId;

                orderPrivateCoachSession.customerId = sessionContract.customerId;
                orderPrivateCoachSession.instructorId = input.instructorId || sessionContract.instructorId;
                orderPrivateCoachSession.serviceId = sessionContract.serviceId;

                await transactionalEntityManager.save(orderPrivateCoachSession);

                orderPrivateCoach.customerId = sessionContract.customerId;
                orderPrivateCoach.message = input.message;
                orderPrivateCoach.memberIds = (sessionContract.service.serviceType === ServiceType.GROUP_SESSION && !isEmpty(input.memberIds)) ? input.memberIds : null
                await transactionalEntityManager.save(orderPrivateCoach);
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                return {
                    success: false,
                    error: OrderPrivateCoachError.TRANSACTION_EXCEPTION,
                    errors: [OrderPrivateCoachError.TRANSACTION_EXCEPTION],
                    errorMessage: JSON.stringify(transaction.message),
                };
            }
            return {orderPrivateCoach, bookingId: orderPrivateCoachSession?.id};
        } catch (error: any) {
            console.log(error);
            return {
                success: false,
                error: OrderPrivateCoachError.EXCEPTION,
                errors: [OrderPrivateCoachError.EXCEPTION],
                errorMessage: JSON.stringify(error.message),
            };
        }
    }

    async cancelPTBookingValidate(bookingId: string){
        const errors:any = [];
        let errorMessage = null;
        const data = {
            orderPrivateCoachSession: await this.context.orderPrivateCoachSession.repository.findOneBy({id:bookingId}),
        }
        const orderPrivateCoach = await this.context.orderPrivateCoach.repository.findOneBy({id:data.orderPrivateCoachSession.orderPrivateCoachId});
        if (!(await accessRulesByRoleHierarchy(this.context, {brandId: orderPrivateCoach.brandId,}))) {
            errors.push(OrderPrivateCoachError.NOT_ALLOWED);
            errorMessage = 'Permission denied';
            return { errors, data, errorMessage };
        }

        if (!data.orderPrivateCoachSession) {
            errors.push(OrderPrivateCoachError.INVALID_SESSION);
            errorMessage = 'Booking not found.';
            return { errors, data, errorMessage };
        }

        const attendSession = await this.context.attendSession.repository.findOneBy({orderPrivateCoachSessionId: bookingId})
        if(attendSession && attendSession.status === PTSessionAttendStatus.ATTENDED){
            errors.push(OrderPrivateCoachError.INVALID_SESSION);
            errorMessage = 'Attended sessions cannot be removed.';
            return { errors, data, errorMessage };
        }

        return { errors, data, errorMessage };
    }

    async cancelPTBookingFromAdmin(bookingId: string) {
        try {
            const { data, errors, errorMessage } = await this.cancelPTBookingValidate(bookingId);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            const { orderPrivateCoachSession } = data;
            const opc:OrderPrivateCoachEntity = await this.repository.findOne({
                where: { id: orderPrivateCoachSession.orderPrivateCoachId },
            });

            if (!opc || opc.status !== PrivateCoachStatus.CANCELED) {
                // const model = new OrderPrivateCoachSessionHistoryEntity();
                // model.orderPrivateCoachSessionId = bookingId;
                // model.eventType = InstructorSessionEventType.CANCELED;
                // await this.connection.manager.save(model);
                // const orderPrivateCoachSession = await this.context.orderPrivateCoachSession.getById(
                //     bookingId
                // );
                opc.status = PrivateCoachStatus.CANCELED
                orderPrivateCoachSession.status = PrivateCoachSessionStatus.CANCELED;
                await this.connection.manager.save(opc);
                await this.connection.manager.save(orderPrivateCoachSession);

                await this.context.instructor.calculateAndUpdatePtBooking(
                    this.connection.manager,
                    orderPrivateCoachSession.instructorId
                );
            }
            return this.successResponse(orderPrivateCoachSession)
        } catch (error: any) {
            console.log('error', error);
            return { success: false, errorMessage: error.message };
        }
    }

    async book(input: any, {customerId, source}: any): Promise<any> {
        try {
            const {data, errors, errorMessage} = await this.saveBookValidate(input, {customerId, source});

            if (!isEmpty(errors) || !data) {
                return this.formatErrors(errors, errorMessage);
            }
            const {instructor, availableSessions, sessionContract, activeSesssionContracts} = data;
            if (source === 'ADMIN') {
                customerId = sessionContract.customerId;
            }
            input.instructorId = input.instructorId || sessionContract.instructorId;

            const shortCode = await this.generateShortCode();

            const country = await this.context.country.getById(instructor.countryId);

            const {currency} = country;

            // as its just booking
            // so no need to pay
            const subtotalMoney = new Money(0, currency.decimalPlace, currency.lowestDenomination, currency.code);

            const subtotal = {
                value: subtotalMoney.toCurrencyValue(),
            };
            const total = subtotal;
            const amountDue = subtotal;

            const orderPrivateCoach = new OrderPrivateCoachEntity();
            let orderPrivateCoachSession = {
                id: '',
            };
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                // Clone references in stack frame
                const cloneActiveSessionContracts = JSON.parse(JSON.stringify(activeSesssionContracts));

                let paymentStatus = PaymentStatus.SUCCESS;
                let orderStatus = PrivateCoachStatus.ACTIVE;

                // Save order private coach in the db
                orderPrivateCoach.name = sessionContract.service.name;
                orderPrivateCoach.shortCode = shortCode;
                // orderPrivateCoach.serviceId = input[0].serviceId;
                orderPrivateCoach.customerId = customerId;
                orderPrivateCoach.subtotal = subtotal.value;
                orderPrivateCoach.total = total.value;
                orderPrivateCoach.pendingAmount = amountDue.value;
                orderPrivateCoach.status = orderStatus;
                orderPrivateCoach.paymentStatus = paymentStatus;
                orderPrivateCoach.countryId = country.id;
                orderPrivateCoach.brandId = instructor.brandId;
                orderPrivateCoach.message = input.message;
                orderPrivateCoach.justBooking = true;
                orderPrivateCoach.paymentStatus = paymentStatus;
                orderPrivateCoach.status = orderStatus;
                orderPrivateCoach.source = source;
                orderPrivateCoach.memberIds = (sessionContract.service.serviceType === ServiceType.GROUP_SESSION && !isEmpty(input.memberIds)) ? input.memberIds : null
                orderPrivateCoach.externalId = input.externalId || null
                orderPrivateCoach.batchNo = input.batchNo || null

                orderPrivateCoach.xAppSource = input.xAppSource;
                orderPrivateCoach.xAppVersion = input.xAppVersion;
                orderPrivateCoach.xAppOs = input.xAppOs;

                const orderPrivateCoachE = await transactionalEntityManager.save(orderPrivateCoach);
                if (source === 'ADMIN') {
                    orderPrivateCoachSession = await this.saveSessionByBookingFromAdmin(
                        transactionalEntityManager,
                        orderPrivateCoach,
                        input,
                        instructor,
                        country,
                        orderStatus,
                        availableSessions,
                        cloneActiveSessionContracts,
                        sessionContract
                    );
                } else {
                    await this.saveSessionsByBooking(
                        transactionalEntityManager,
                        orderPrivateCoach,
                        input,
                        instructor,
                        country,
                        orderStatus,
                        availableSessions,
                        activeSesssionContracts,
                        sessionContract
                    );
                }

                if (orderPrivateCoachE.paymentStatus === PaymentStatus.SUCCESS) {
                    await this.updatePendingAmount(transactionalEntityManager, orderPrivateCoachE, 0.0);
                    await this.updateSessions(transactionalEntityManager, orderPrivateCoachE);
                    await this.context.instructor.calculateAndUpdatePtBooking(transactionalEntityManager, instructor.id);
                }
            });

            if (transaction && transaction.error && transaction.error.length > 0) {
                console.log(transaction.error);
                return {
                    error: OrderPrivateCoachError.TRANSACTION_EXCEPTION,
                    errors: [OrderPrivateCoachError.TRANSACTION_EXCEPTION],
                    errorMessage: JSON.stringify(transaction.message),
                };
            }
            return {orderPrivateCoach, bookingId: orderPrivateCoachSession?.id};
        } catch (error: any) {
            console.log(error);
            return {
                error: OrderPrivateCoachError.EXCEPTION,
                errors: [OrderPrivateCoachError.EXCEPTION],
                errorMessage: JSON.stringify(error.message),
            };
        }
    }

    async saveSessions(
        orderPrivateCoach: OrderPrivateCoach,
        input: any,
        country: any,
        services: any,
        availableSessions: any,
        sessionContract: any
    ) {
        const {id: orderPrivateCoachId, shortCode, customerId} = orderPrivateCoach;

        const newSessions: any[] = [];
        forEach(input, ({instructorId, serviceId, sessions}: any) => {
            let amount = 0;
            const service = services ? find(services, (s) => (s.serviceId = serviceId)) : null;
            if (service) {
                amount = Number(service.totalCost ? Number(service.totalCost) : 0.0);
            }
            if (sessions && Array.isArray(sessions) && sessions.length > 0) {
                // console.log('sessions', sessions);
                forEach(sessions, ({openTime, forDate: sessionDate}: any) => {
                    let day: number;
                    if (country) {
                        day = moment(sessionDate).clone().tz(country.timeZoneIdentifier).day() + 1;
                    } else {
                        day = moment(sessionDate).clone().day() + 1;
                    }
                    const {openDuration} = find(
                        availableSessions,
                        (s: any) => s.instructorId === instructorId && Number(s.day) === Number(day) && s.openTime === openTime
                    );
                    if (openDuration) {
                        newSessions.push({
                            orderPrivateCoachId,
                            shortCode,
                            customerId,
                            instructorId,
                            serviceId,
                            sessionDate,
                            openTime,
                            openDuration,
                            sessionContractId: sessionContract.id,
                            amount,
                            status:
                                orderPrivateCoach.status === PrivateCoachStatus.ACTIVE
                                    ? PrivateCoachSessionStatus.ACTIVE
                                    : PrivateCoachSessionStatus.INACTIVE,
                        });
                    }
                });
            } else {
                newSessions.push({
                    orderPrivateCoachId,
                    shortCode,
                    customerId,
                    instructorId,
                    serviceId,
                    sessionDate: moment(),
                    openTime: '00:01:01',
                    openDuration: 0,
                    amount: 0,
                    status: PrivateCoachSessionStatus.INIT,
                    sessionContractId: sessionContract.id,
                });
            }
        });
        if (!isEmpty(newSessions)) {
            // start adding new ones from the table
            await this.connection.manager
                .createQueryBuilder()
                .insert()
                .into(OrderPrivateCoachSessionEntity)
                .values(newSessions)
                .execute();
        }
        return filter(newSessions, (ns) => ns.status !== PrivateCoachSessionStatus.INIT);
    }

    async saveSessionsByBooking(
        transactionalEntityManager: any,
        orderPrivateCoach: OrderPrivateCoach,
        input: any,
        instructor: any,
        country: any,
        orderStatus: string,
        availableSessions: any,
        activeSesssionContracts: any,
        sessionContract: any
    ) {
        const {id: orderPrivateCoachId, shortCode, customerId, source, justBooking} = orderPrivateCoach;

        const newSessions: any[] = [];
        const {instructorId, sessions} = input;

        let amount = 0;
        let possibleContractIds = activeSesssionContracts.possibleContractIds;
        let serviceIds = activeSesssionContracts.serviceIds;
        forEach(sessions, ({openTime, closeTime, forDate: sessionDate, gymStudioId}: any) => {
            let day: number;
            if (country) {
                day = moment(sessionDate).clone().tz(country.timeZoneIdentifier).day() + 1;
            } else {
                day = moment(sessionDate).clone().day() + 1;
            }
            let openDur = 0;
            if (source === 'ADMIN') {
                const openDatetime = moment(moment(sessionDate).format('YYYY-MM-DD') + ' ' + openTime);
                const closeDatetime = moment(moment(sessionDate).format('YYYY-MM-DD') + ' ' + closeTime);
                const duration = moment.duration(closeDatetime.diff(openDatetime));
                const mins = duration.asMinutes();
                if (mins && isNumber(mins)) {
                    openDur = Number(mins);
                }
            } else {
                const {openDuration} = find(
                    availableSessions,
                    (s: any) => Number(s.day) === Number(day) && s.openTime === openTime
                );
                openDur = openDuration;
            }

            if (openDur) {
                const sessionContractId = possibleContractIds.shift();
                const serviceId = serviceIds[sessionContractId];
                newSessions.push({
                    orderPrivateCoachId,
                    shortCode,
                    customerId,
                    instructorId,
                    gymStudioId: gymStudioId ? gymStudioId : null,
                    sessionDate,
                    openTime,
                    openDuration: openDur,
                    amount,
                    sessionContractId,
                    serviceId,
                    status: justBooking ? PrivateCoachSessionStatus.ACTIVE : PrivateCoachSessionStatus.INACTIVE
                });
            }
        });

        if (!isEmpty(newSessions)) {
            // start adding new ones from the table
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(OrderPrivateCoachSessionEntity)
                .values(newSessions)
                .execute();
        }

        return filter(newSessions, (ns) => ns.status !== PrivateCoachSessionStatus.INIT);
    }

    async saveSessionByBookingFromAdmin(
        transactionalEntityManager: any,
        orderPrivateCoach: OrderPrivateCoach,
        input: any,
        instructor: any,
        country: any,
        orderStatus: string,
        availableSessions: any,
        activeSesssionContracts: any,
        sessionContract: any
    ) {
        const {id: orderPrivateCoachId, shortCode, customerId, source, justBooking} = orderPrivateCoach;
        const {instructorId, sessions} = input;
        const {totalCost, totalSessions} = sessionContract
        let amount = totalCost / totalSessions;
        //let possibleContractIds = activeSesssionContracts.possibleContractIds;
        //let serviceIds = activeSesssionContracts.serviceIds;
        let openDur = 0;
        const openDatetime = moment(moment(sessions.forDate).format('YYYY-MM-DD') + ' ' + sessions.openTime);
        const closeDatetime = moment(moment(sessions.forDate).format('YYYY-MM-DD') + ' ' + sessions.closeTime);
        const duration = moment.duration(closeDatetime.diff(openDatetime));
        const mins = duration.asMinutes();
        if (mins && isNumber(mins)) {
            openDur = Number(mins);
        }
        let newSession = {};
        if (openDur) {
            //const sessionContractId = possibleContractIds.shift();
            //const serviceId = serviceIds[sessionContract.id];
            newSession = {
                orderPrivateCoachId,
                shortCode,
                customerId,
                instructorId,
                gymStudioId: sessions.gymStudioId ? sessions.gymStudioId : null,
                sessionDate: sessions.forDate,
                openTime: sessions.openTime,
                openDuration: openDur,
                amount,
                sessionContractId: sessionContract.id,
                serviceId: sessionContract.serviceId,
                status: justBooking ? PrivateCoachSessionStatus.ACTIVE : PrivateCoachSessionStatus.INACTIVE
            };
        }
        let session;
        if (newSession) {
            // start adding new ones from the table
            session = await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(OrderPrivateCoachSessionEntity)
                .values(newSession)
                .execute();
        }
        return session && session.raw && session.raw.length > 0 ? session.raw[0] : {};
    }

    async updatePendingAmount(transactionalEntityManager: any, orderPrivateCoach: OrderPrivateCoach, pendingAmount: number) {
        if (orderPrivateCoach) {
            orderPrivateCoach.pendingAmount = pendingAmount;
            await transactionalEntityManager.save(orderPrivateCoach);
        }
    }

    async sessionContractPaid(transactionalEntityManager: any, model: any, pendingAmount: number) {
        if (model) {
            model.isPaid = pendingAmount <= 0;
            model.pendingAmount = pendingAmount
            await transactionalEntityManager.save(model);
        }
    }

    // shuld be called when booking has been done - (on payment success)
    // async addBookingCounts(transactionalEntityManager: any, orderPrivateCoachId: any) {
    //   let res = groupBy(
    //     camelcaseKeys(
    //       await transactionalEntityManager.query(
    //         `select id, instructor_id from order_private_coach_sessions where  order_private_coach_id = $1 and status = $2;`,
    //         [orderPrivateCoachId, PrivateCoachSessionStatus.ACTIVE]
    //       )
    //     ),
    //     'instructorId'
    //   );
    //   if (res) {
    //     const prom = [];
    //     for (const k in res) {
    //       if (res[k] && Array.isArray(res[k]) && res[k].length > 0)
    //         prom.push(this.context.instructor.calculateAndUpdatePtBooking(transactionalEntityManager, k));
    //     }
    //     await Promise.all(prom);
    //   }
    // }

    // async createSessionContract(customerId: string, services: any, source: string, input: any, message: any) {
    //     const service = find(services, (s: any) => s.id === input[0].serviceId);
    //     if (service && source === 'MOBILE' && input) {
    //         const model = new SessionContract();
    //         model.customerId = customerId;
    //         model.instructorId = input[0].instructorId;
    //         model.startDate = moment().toDate();
    //         model.endDate = moment().add(Number(service.sessionDuration), 'days').toDate();
    //         model.serviceId = service.id;
    //         model.totalCost = Number(service.totalCost);
    //         model.sessionDuration = Number(service.sessionDuration);
    //         model.totalSessions = Number(service.totalSessions);
    //         model.groupNumber = Number(service.groupNumber);
    //         model.status = SessionContractStatus.ACTIVE;
    //         model.source = source;
    //         model.note = message;
    //         model.createdById = customerId;
    //         model.lastEditedById = customerId;
    //         await this.connection.manager.save(model);
    //         /**
    //          * Publish kafka event
    //          * */
    //         // const instructor: Instructor = await this.context.instructor.getById(model.instructorId);
    //         // const country = await this.context.country.getById(instructor.countryId);
    //         // this.context.kafkaProducer.publish(PublishToTopics.BookAPrivateCoach, {
    //         //   ownerId: customerId,
    //         //   gymId: instructor.gymId,
    //         //   salesBy: null,
    //         //   serviceContractDetails: {
    //         //     currencyCode: country.currency.code,
    //         //     serviceId: model.serviceId,
    //         //     instructorId: model.instructorId,
    //         //     totalCost: Number(service.totalCost),
    //         //   },
    //         // });
    //         return model;
    //     }
    //     return null;
    // }

    async updateSessions(transactionalEntityManager: any, orderPrivateCoach: any) {
        if (orderPrivateCoach) {
            await transactionalEntityManager
                .createQueryBuilder()
                .update(OrderPrivateCoachSessionEntity)
                .set({status: PrivateCoachSessionStatus.ACTIVE})
                .where('order_private_coach_id = :id and status not in (:status1, :status2)', {
                    id: orderPrivateCoach.id,
                    status1: PrivateCoachSessionStatus.INIT.toString(),
                    status2: PrivateCoachSessionStatus.CANCELED.toString(),
                })
                // .where('status <> :status', { status: PrivateCoachSessionStatus.CANCELED.toString()  })
                .execute();
        }
    }

    async generateRandomString() {
        const plainText = uuidv4();
        return plainText;
    }

    // marking paid as from the callback if 3ds was ON
    async markPtSessionPaid(order: OrderPrivateCoachEntity) {
        if (!order) {
            console.log('order id pt not found - 3ds callback');
            return;
        }
        const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
            if (order.status === PrivateCoachStatus.ACTIVE) {
                const orderPrivateCoachSession = await this.context.orderPrivateCoachSession.getFirstByOrderPrivateCoachId(
                    order.id,
                );
                if (orderPrivateCoachSession) {
                    const sessionContract = await this.context.sessionContract.getById(
                        orderPrivateCoachSession.sessionContractId,
                    );
                    if (sessionContract) {
                        await this.sessionContractPaid(transactionalEntityManager, sessionContract, order.pendingAmount);
                    }
                }
                await this.updatePendingAmount(transactionalEntityManager, order, 0.0);
                await this.updateSessions(transactionalEntityManager, order);
                await this.context.instructor.calculateAndUpdatePtBooking(
                    transactionalEntityManager,
                    orderPrivateCoachSession.instructorId,
                );
            }
        });
    }

    /**
     * Update session-contract and order-private-coach-session with chosen
     * instructor for syncing service packs with session contracts
     * */
    async findAndUpdateSessionContractInstructor(input: FindAndUpdateSessionContractInstructor) {
        const {source, instructorId, sessionContractId} = input
        if (source === 'ADMIN') {
            await this.connection
                .createQueryBuilder()
                .update(OrderPrivateCoachSession)
                .set({instructorId})
                .where('session_contract_id = :sessionContractId', {sessionContractId})
                .execute();

            await this.connection
                .createQueryBuilder()
                .update(SessionContract)
                .set({instructorId})
                .where('id = :id', {id: sessionContractId})
                .execute();
        }
    }
}
// const bookedSessions = await transactionalEntityManager
//         .getRepository(OrderPrivateCoachSessionEntity)
//         .find({ where: { orderPrivateCoachId: orderPrivateCoach.id } })
