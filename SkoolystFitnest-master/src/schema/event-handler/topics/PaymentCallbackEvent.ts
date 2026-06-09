export default class PaymentCallbackEvent {
    context: any;
    topic: string;
    payload: any;
    constructor(context: any, topic: string, payload: any) {
        this.context = context;
        this.topic = topic;
        this.payload = payload;
    }
    async run() {
        try {
            if (this.payload && this.payload.data && this.payload.data.orderId) {
                const { type } = this.payload;
                const { discountDetails, orderType } = this.payload.data;
                // console.log("in payment call back event listner: ", discountDetails);
                // if (type === 'UPDATE' && discountDetails) {
                //   // await this.context.discount.updateDiscountUsageCount(discountDetails.id);
                // }
            }
        } catch (error: any) {
            console.log('PaymentCallbackEvent Error: ', error);
        }
    }
}