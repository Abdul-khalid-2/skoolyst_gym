import StripePayment from './stripe';
import {paymentProviders} from './enum';
import Context from "../context";

export default class PaymentService {
    connection: any;
    context: Context;
    paymentProviders: any;

    constructor(connection: any, context: any) {
        this.connection = connection;
        this.context = context;
        this.paymentProviders = {
            [paymentProviders.STRIPE]: new StripePayment(context),
        }
    }

    detectPaymentProvider() {
        return paymentProviders.STRIPE;
    }
}
