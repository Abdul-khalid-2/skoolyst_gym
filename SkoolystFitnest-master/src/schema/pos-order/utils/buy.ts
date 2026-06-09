import BaseModel from '../../baseModel';
import {PosOrder as PosOrderEntity} from '../../../database/entity/PosOrder';
import {PosOrderItem as PosOrderItemEntity} from '../../../database/entity/PosOrderItem';
import {PosOrderError, PosOrderStatus, PosTotalType} from '../enum';
import {createLoaders} from '../loaders';
import {cryptoRandomString} from '../../../shared/lib/util';
import {filter, find, forEach, isEmpty, map, sumBy, uniqBy} from 'lodash';
import Money from '../../../shared/lib/currency';
import {accessRulesByRoleHierarchy} from '../../../shared/directives/DataRoleUtils';
import {OrderType, PaymentStatus} from "../../root/enum";
import {PaymentPayload} from "../../payment/interfaces";
import {PosStatus} from "../../pos-category/enum";
import {createPayment} from "../../../shared/lib/paymentUtils";
import {In} from "typeorm";
import {InvoiceType} from "../../payment/enum";

export default class BuyAPosOrder extends BaseModel {
    repository: any;
    connection: any;
    loaders: any;

    constructor(connection: any, context: any) {
        super(connection, connection.getRepository(PosOrderEntity), context);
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

    async invoiceComponents(products: any, country: any, input: any) {
        const {currency} = country;
        const newProducts: any = [];
        let totalTax: any = 0.0;
        let taxRate: any = 0.0;

        products.forEach((el: any) => {
            const node = el;
            const prodInReq = find(input.products, (p) => p.posProductId === node.id);
            node.quantity = prodInReq.quantity;

            node.price = Number(node.price) * Number(prodInReq.quantity);
            if (node.vatAdjusted === false) {
                const v = (Number(country.vat) / 100) * Number(node.price);
                totalTax += v;
            }
            newProducts.push(node);
        });
        const allSubtotal = sumBy(newProducts, (np: any) => np.price);

        if (Number(allSubtotal) > 0 && Number(totalTax) > 0) {
            taxRate = Number(((totalTax / allSubtotal) * 100).toFixed(2));
        }

        const subtotalMoney = new Money(allSubtotal, currency.decimalPlace, currency.lowestDenomination, currency.code);

        const subtotal = {
            value: subtotalMoney.toCurrencyValue(),
        };

        const totalVatFinal = {
            value: new Money(totalTax, currency.decimalPlace, currency.lowestDenomination, currency.code).toCurrencyValue(),
        };

        const total = new Money(allSubtotal, currency.decimalPlace, currency.lowestDenomination, currency.code);

        // For now, amount due is same as total
        const amountDue = total;

        return {amountDue, subtotal, total, newProducts, totalTax: totalVatFinal, taxRate};
    }

    async saveValidate(input: any) {
        const errors = [];
        let errorMessage = null;
        const data: any = {
            products: await this.context.posProduct.repository.find({
                relations: ['gym','gym.brand','gym.brand.country'],
                where: { id: In(map(input.products, (p: any) => p.posProductId)) }
            }),
        };
        if (!data.products || (Array.isArray(data.products) && data.products.length === 0)) {
            errors.push(PosOrderError.PRODUCT_REQUIRED);
        } else {
            if (
                !(await accessRulesByRoleHierarchy(this.context, {
                    gymId: input.gymId,
                }))
            ) {
                errors.push(PosOrderError.NOT_ALLOWED);
                errorMessage = `You're not allowed to perform any action`;
            } else {
                if (data.products.length !== input.products.length) {
                    errors.push(PosOrderError.PRODUCT_NOT_FOUND);
                }

                data.products.forEach((el: any) => {
                    if (el.gymId !== input.gymId) {
                        errors.push(PosOrderError.NOT_IN_INVENTORY);
                    }
                });

                const zeroQuantity = filter(input.products, (p) => Number(p.quantity) <= 0);

                if (zeroQuantity.length > 0) {
                    errors.push(PosOrderError.INVALID_FIELD_DATA);
                    errorMessage = `Quantity for any product can not be 0`;
                }

                const notActiveProducts = filter(data.products, (p) => p.status !== PosStatus.ACTIVE);

                let uniqProducts = uniqBy(input.products, 'posProductId');
                if (data.products.length !== uniqProducts.length) {
                    errors.push(PosOrderError.PRODUCT_CART_NOT_UNIQUE);
                }

                if (notActiveProducts && notActiveProducts.length > 0) {
                    errors.push(PosOrderError.PRODUCT_INACTIVE);
                    errorMessage = `${notActiveProducts[0].name} is not active`;
                }

                forEach(input.products, (el1: any) => {
                    const curProduct = find(data.products, (c: any) => c.id === el1.posProductId);
                    if (curProduct) {
                        if (Number(curProduct.quantity) < Number(el1.quantity)) {
                            errors.push(PosOrderError.NOT_IN_STOCK);
                            errorMessage = `${curProduct.name} is out of stock`;
                        }
                    } else {
                        errors.push(PosOrderError.NOT_IN_STOCK);
                        errorMessage = `Exception`;
                    }
                });
            }
        }
        return {errors, data, errorMessage};
    }

    async buy(input: any): Promise<any> {
        let errorMessage2: any = null;
        let errors2: any = [];
        let error2 = null;
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }

            let {products} = data;
            const shortCode = await this.generateShortCode();
            const {country} = products[0].gym.brand;

            const {subtotal, total, amountDue, totalTax, taxRate, newProducts} = await this.invoiceComponents(
                products,
                country,
                input
            );
            products = newProducts;

            let paymentUrl = null;
            let paymentStatus = PaymentStatus.PENDING;
            let orderStatus = PosOrderStatus.INACTIVE;
            let posOrderE: any;

            const checkNonDiscountedProducts = (products: any, discountDetails: any) => {
                return products.filter((product: any) => !discountDetails.posProductIds?.includes(product.id));
            };

            let discountDetails, discountedAmount = 0, discountValue;
            if (input.discountId) {
                discountDetails = await this.context.discount.repository.findOneBy({id: input?.discountId});
                if (discountDetails.error) {
                    return {
                        error: PosOrderError.EXCEPTION,
                        errors: [PosOrderError.EXCEPTION],
                        errorMessage: JSON.stringify(discountDetails.error),
                    };
                }

                let nonDiscountedProducts = checkNonDiscountedProducts(products, discountDetails);
                if (!isEmpty(nonDiscountedProducts)) {
                    const missingProductNames = nonDiscountedProducts.map((product: any) => product.name).join(', ');
                    return {
                        error: PosOrderError.EXCEPTION,
                        errors: [PosOrderError.EXCEPTION],
                        errorMessage: `Selected discount not applicable for ${missingProductNames}`
                    };
                }

                if (discountDetails.percentage) {
                    discountValue = total.value * (discountDetails.percentage / 100);
                    if (discountDetails.maxLimit && discountValue > discountDetails.maxLimit) {
                        discountValue = discountDetails.maxLimit;
                    }
                    discountedAmount = parseFloat(discountValue);
                } else {
                    discountedAmount = parseFloat(discountDetails.fixedAmount);
                }
            }

            const posOrder = new PosOrderEntity();
            posOrder.shortCode = shortCode;
            posOrder.customerId = input.customerId;
            posOrder.discountedAmount = discountedAmount;
            posOrder.subtotal = subtotal.value;
            posOrder.total = total.value - discountedAmount;
            posOrder.amountDue = amountDue.value;
            posOrder.totalTax = totalTax.value;
            posOrder.taxRate = taxRate;
            posOrder.status = orderStatus;
            posOrder.paymentStatus = paymentStatus;
            posOrder.gymId = input.gymId;
            posOrder.walkinCustomer = input.walkinCustomer;
            posOrder.message = input.message;
            posOrder.paymentMethod = input.paymentMethod ? input.paymentMethod.paymentScheme : null;
            if (input.salesById) {
                posOrder.createdById = input.salesById;
                posOrder.lastUpdatedById = input.salesById;
            } else {
                posOrder.createdById = this.context.adminId;
                posOrder.lastUpdatedById = this.context.adminId;
            }

            posOrder.xAppSource = input.xAppSource;
            posOrder.xAppVersion = input.xAppVersion;
            posOrder.xAppOs = input.xAppOs;

            posOrderE = await this.connection.manager.save(posOrder);
            await this.saveProducts(this.connection.manager, posOrder, products);

            /**
             * Make payment
             * */
            const payload:PaymentPayload = {
                orderId:posOrder.id,
                orderType: OrderType.POS,
                discountedAmount,
                discountDetails,
                currencyCode: country.currency.code,
                amount: posOrder.amountDue,
                paymentMethod:input.paymentMethod,
                cocCardId: input.cocCardId,
                customerId: posOrder.customerId,
                payload: {
                    gymId: input.gymId,
                    countryId: country.id,
                    operationName: "POS purchase",
                    orderTitle: "POS purchase",
                    orderDescription: `${map(products, (p: any) =>
                        p.name +
                        '<br/>' +
                        'Quantity: ' +
                        p.quantity.toString() +
                        '<br/>' +
                        'Price: ' +
                        (country.currency.code + ' ' + p.price)
                    ).join('<br/>------------------<br/>')}`,
                    isShipped: false,
                    isDelivered: false,
                },
                customerInitiated: true,
                taxRate: posOrder.taxRate,
                totalTax: posOrder.totalTax,
            }
            const psResponse: any = await createPayment(this.context,payload);
            if (psResponse.errors && Array.isArray(psResponse.errors) && psResponse.errors.length > 0) {
                paymentStatus = PaymentStatus.FAILURE;
                errorMessage2 = psResponse.errorMessage;
                errors2 = psResponse.errors;
                error2 = psResponse.errors[0];
            } else if (psResponse.approved) {
                paymentStatus = PaymentStatus.SUCCESS;
                orderStatus = PosOrderStatus.ACTIVE;
            } else if (psResponse.paymentUrl) {
                paymentUrl = psResponse.paymentUrl;
            }

            /**
             * Publish kafka event
             * */
            // try {
            //     if (paymentStatus === PaymentStatus.SUCCESS && !error2) {
            //         this.context.kafkaProducer.publish(PublishToTopics.POSPurchase, {
            //             customerId: input.customerId,
            //             gymId: input.gymId,
            //             adminId: posOrder.createdById,
            //             posData: {
            //                 id: posOrderE.id,
            //                 walkinCustomer: input.walkinCustomer,
            //                 shortCode: posOrderE.shortCode,
            //                 total: posOrder.total,
            //                 taxRate: posOrder.taxRate,
            //                 discountId: input.discountId || null,
            //                 discountedAmount,
            //                 discountDetails,
            //                 items: products,
            //             },
            //         });
            //     }
            // } catch (error: any) {
            //     console.log('Something wrong with membership service', error.message);
            // }

            posOrderE.paymentId = psResponse && psResponse.payment ? psResponse.payment.id : null;
            posOrderE.paymentStatus = paymentStatus;
            posOrderE.status = orderStatus;
            posOrderE.message = errorMessage2;
            await this.connection.manager.save(posOrderE);

            return {posOrder, paymentUrl, error: error2, errors: errors2, errorMessage: errorMessage2};
        } catch (error:any) {
            console.log(error);
            return {
                error: PosOrderError.EXCEPTION,
                errors: [PosOrderError.EXCEPTION],
                errorMessage: JSON.stringify(error.message),
            };
        }
    }

    async posOrderInvoice(input: any): Promise<any> {
        let errorMessage2: any = null;
        let errors2: any = [];
        let error2 = null;
        try {
            const {data, errors, errorMessage} = await this.saveValidate(input);
            errors2 = errors;
            error2 = Array.isArray(errors2) && errors2.length > 0 ? errors2[0] : null;
            errorMessage2 = errorMessage;

            let {products} = data;
            const {country} = products[0].gym.brand;

            const {subtotal, total, amountDue, totalTax, taxRate, newProducts} = await this.invoiceComponents(
                products,
                country,
                input
            );

            const totals = [
                {type: PosTotalType.SUBTOTAL, price: subtotal},
                {type: PosTotalType.TOTAL, price: total},
                {type: PosTotalType.VAT, price: totalTax},
                {type: PosTotalType.AMOUNT_DUE, price: amountDue},
                {type: PosTotalType.TAX_RATE, price: taxRate},
            ];

            products = newProducts;

            return {country, totals, products, error: error2, errors: errors2, errorMessage: errorMessage2};
        } catch (error: any) {
            console.log(error);
            return {
                error: PosOrderError.EXCEPTION,
                errors: [PosOrderError.EXCEPTION],
                errorMessage: JSON.stringify(error.message),
            };
        }
    }

    async saveProducts(
        transactionalEntityManager: any,
        order: { id: string; shortCode: string; customerId: string },
        products: any
    ) {
        const {id: posOrderId, shortCode, customerId} = order;
        const newProductItems: any[] = [];
        forEach(products, (p: any) => {
            newProductItems.push({
                name: p.name,
                posOrderId,
                shortCode,
                customerId,
                posProductId: p.id,
                amount: p.price,
                quantity: p.quantity,
                vatAdjusted: p.vatAdjusted,
                status: p.status,
            });
        });

        if (!isEmpty(newProductItems)) {
            // start adding new ones from the table
            await transactionalEntityManager
                .createQueryBuilder()
                .insert()
                .into(PosOrderItemEntity)
                .values(newProductItems)
                .execute();
        }

        return newProductItems;
    }

    async markPaid(orderId: string, paymentStatus: string, message?: string) {
        const order = await this.context.posOrder.getById(orderId);
        if (order) {
            const transaction = await this.connection.manager.transaction(async (transactionalEntityManager: any) => {
                order.paymentStatus = paymentStatus;

                if (message) {
                    order.message = message;
                }

                if (paymentStatus === PaymentStatus.SUCCESS) {
                    order.message = '';
                }
                order.status = paymentStatus === PaymentStatus.SUCCESS ? PosOrderStatus.ACTIVE : PosOrderStatus.INACTIVE;
                const posO = await transactionalEntityManager.save(order);

                if (paymentStatus === PaymentStatus.SUCCESS) {
                    await this.updateAmountDue(transactionalEntityManager, posO, 0.0);
                    await this.updateSessions(transactionalEntityManager, posO);
                }
            });
        } else {
            console.log('order id pos order not found - 3ds callback');
        }
    }

    async updateAmountDue(transactionalEntityManager: any, order: any, amountDue: number) {
        if (order) {
            order.amountDue = amountDue;
            await transactionalEntityManager.save(order);
        }
    }

    async updateSessions(transactionalEntityManager: any, order: any) {
        if (order) {
            const items = await this.context.posOrderItem.getAllByPosOrderId(order.id);
            const prom = map(items, (i: any) =>
                transactionalEntityManager.query(
                    `update pos_products set quantity = quantity - ${i.quantity} where id = '${i.posProductId}'`
                )
            );
            await transactionalEntityManager
                .createQueryBuilder()
                .update(PosOrderItemEntity)
                .set({status: PosOrderStatus.ACTIVE.toString()})
                .where('pos_order_id = :id', {
                    id: order.id,
                })
                .execute();
            await Promise.all(prom);
        }
    }

    async updateValidate(input: any) {
        let success = true;
        const errors = [];
        let errorMessage = null;
        if (!input.orderId) {
            success = false;
            errors.push(PosOrderError.INVALID_FIELD_DATA);
            errorMessage = `Order Id is required`;
        }
        if (!input.salesById) {
            success = false;
            errors.push(PosOrderError.INVALID_FIELD_DATA);
            errorMessage = `salesBy Id is required`;
        }
        return {success, errors, errorMessage};
    }

    async updateOrder(input: any): Promise<any> {
        try {
            const {success, errors, errorMessage} = await this.updateValidate(input);
            if (!isEmpty(errors)) {
                return this.formatErrors(errors, errorMessage);
            }
            // Update pos order in the db
            if (input.salesById) {
                await this.connection.manager
                    .createQueryBuilder()
                    .update(PosOrderEntity)
                    .set({createdById: input.salesById, lastUpdatedById: input.salesById})
                    .where('id = :id', {
                        id: input.orderId,
                    })
                    .execute();
            }
            return {success, errors, errorMessage};
        } catch (error: any) {
            console.log(error);
            return {
                error: PosOrderError.EXCEPTION,
                errors: [PosOrderError.EXCEPTION],
                errorMessage: JSON.stringify(error.message),
            };
        }
    }
}
