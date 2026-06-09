import Factory from './factory';

export default class EventHandler {
    context: any;
    constructor(context: any) {
        this.context = context;
    }

    async handle(data: any) {
        try {
            const topic = data.topic;
            const payload = JSON.parse(data.value);
            const factory = new Factory(topic, payload, this.context);
            await factory.run();
        } catch (error: any) {
            console.log('Event Handler Error', error);
        }
    }
}