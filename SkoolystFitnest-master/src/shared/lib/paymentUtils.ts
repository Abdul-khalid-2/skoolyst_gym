import { OrderPrivateCoachError } from '../../schema/order-private-coach/enum';
import { PaymentPayload } from "../../schema/payment/interfaces";
import { PaymentStatus } from "../../schema/root/enum";
import Context from "../../schema/context";

export async function createPayment(context:Context,payload: PaymentPayload)
{
    const res: any = {
        errors: [],
        errorMessage: '',
        approved: false,
        payment: null,
        paymentUrl: null,
        forceSuccess: false,
    }

    if (Number(payload.amount) === 0 && !payload.refundAmount) {
        res.approved = true;
        res.forceSuccess = true;
        return res;
    }

    try {
        const {payment, paymentUrl, paymentMethod, errors, errorMessage} = await context.payment.payment(payload)
        res.payment = payment;
        res.paymentUrl = paymentUrl;
        res.paymentMethod = paymentMethod;
        if (errors && Array.isArray(errors) && errors.length > 0) {
            res.errors.push(OrderPrivateCoachError.PAYMENT_EXCEPTION);
            res.approved = false;
            res.errorMessage = errorMessage;
        } else if (payment) {
            if ([PaymentStatus.SUCCESS,PaymentStatus.REFUNDED].includes(payment.paymentStatus)) {
                res.approved = true;
            } else if (!paymentUrl) {
                res.errors.push(OrderPrivateCoachError.PAYMENT_EXCEPTION);
                res.approved = false;
                res.errorMessage = errorMessage ? errorMessage : 'Something went wrong. Please contact support.';
            }
        }
    } catch (error: any) {
        console.log(error);
        res.errors.push(OrderPrivateCoachError.PAYMENT_EXCEPTION);
        res.approved = false;
        res.errorMessage = 'instructors service: ' + error.message;
    }
    return res;
}